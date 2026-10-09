import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise, Prescription } from '../exercise/types'
import type { UserProfile, Weekday } from '../profile/types'
import type { RoutineItem } from '../routine/types'
import { DEFAULT_SAFETY_POLICY, type SafetyPolicy } from '../safety/types'
import { computeReadiness } from '../safety/readiness'
import { dailyCheckIns, dayKey } from '../session/checkin'
import type { ActivityKind, DailyCheckIn, SessionLog } from '../session/types'
import type { BodyRegion, Goal, Method, Timing } from '../shared/taxonomy'
import {
  DEFAULT_RECOMMENDATION_POLICY,
  type RecommendationPolicy,
} from './policy'
import type {
  ExcludedMethod,
  GeneratedRoutine,
  Recommendation,
  RecommendationCatalog,
  RecommendationInput,
  RecommendationReason,
} from './types'

const WEEKDAY_BY_INDEX: Weekday[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
]

const GOAL_REGIONS: Record<Goal, BodyRegion[]> = {
  'ankle-dorsiflexion': ['ankle-foot'],
  'hip-rotation': ['hip-adductors'],
  'adductor-length': ['hip-adductors'],
  'thoracic-extension': ['thoracic-spine'],
  'thoracic-rotation': ['thoracic-spine'],
  'shoulder-flexion': ['shoulder-scapula'],
  'shoulder-external-rotation': ['shoulder-scapula'],
  'scapular-control': ['shoulder-scapula'],
  'wrist-extension': ['wrist-elbow'],
  'neck-control': ['neck'],
  'knee-control': ['knee'],
  'end-range-strength': [],
  recovery: ['full-body'],
  'general-mobility': ['full-body'],
}

const ACTIVITY_REGIONS: Partial<Record<ActivityKind, BodyRegion[]>> = {
  kickboxing: ['hip-adductors', 'ankle-foot', 'thoracic-spine'],
  mma: ['hip-adductors', 'ankle-foot', 'thoracic-spine', 'neck'],
  crossfit: [
    'shoulder-scapula',
    'thoracic-spine',
    'ankle-foot',
    'hip-adductors',
  ],
  hiking: ['ankle-foot', 'hip-adductors', 'knee'],
}

const ACTIVITY_TIMING: Partial<Record<ActivityKind, Timing>> = {
  kickboxing: 'pre-combat',
  mma: 'pre-combat',
  crossfit: 'pre-crossfit',
  hiking: 'morning',
}

const NIGHT_METHODS: Method[] = ['static', 'breathing', 'car']
const DYNAMIC_METHODS: Method[] = ['dynamic', 'car']
const GENERAL_METHODS: Method[] = ['dynamic', 'car', 'loaded-rom']

function weekdayOf(now: Date): Weekday {
  return WEEKDAY_BY_INDEX[now.getDay()] ?? 'mon'
}

function intersects<T>(set: Set<T>, values: T[]): boolean {
  return values.some((value) => set.has(value))
}

function scalePrescription(
  prescription: Prescription,
  multiplier: number,
): Prescription {
  return {
    ...prescription,
    sets: Math.max(1, Math.round(prescription.sets * multiplier)),
  }
}

function collectRecentLoad(
  sessions: SessionLog[],
  catalog: RecommendationCatalog,
  now: Date,
  hours: number,
): { regions: Set<BodyRegion>; methods: Set<Method> } {
  const since = now.getTime() - hours * 3_600_000
  const regions = new Set<BodyRegion>()
  const methods = new Set<Method>()
  const byId = new Map(
    catalog.exercises.map((exercise) => [exercise.id, exercise]),
  )

  for (const session of sessions) {
    if (new Date(session.startedAt).getTime() < since) continue
    for (const item of session.completedItems) {
      const exercise = byId.get(item.exerciseId)
      if (!exercise) continue
      for (const region of exercise.regions) regions.add(region)
      for (const method of exercise.methods) methods.add(method)
    }
  }

  return { regions, methods }
}

/**
 * Ajusta una prescripción para que no supere un presupuesto de segundos,
 * reduciendo series (mínimo 1) para que un solo ejercicio no acapare la rutina.
 */
function scaleToBudget(
  prescription: Prescription,
  budgetSeconds: number,
): Prescription {
  if (estimatePrescriptionSeconds(prescription) <= budgetSeconds) {
    return prescription
  }
  for (let sets = prescription.sets - 1; sets >= 1; sets -= 1) {
    const candidate = { ...prescription, sets }
    if (estimatePrescriptionSeconds(candidate) <= budgetSeconds) {
      return candidate
    }
  }
  return { ...prescription, sets: 1 }
}

/**
 * Construye una rutina completa repartiendo el tiempo objetivo entre varios
 * ejercicios (nunca uno solo): limita cada ejercicio a una fracción del total,
 * garantiza un mínimo de ejercicios y para al cubrir el tiempo objetivo.
 */
function buildGeneratedRoutine(
  pool: Exercise[],
  targetMinutes: number,
  volumeMultiplier: number,
  titleKey: string,
  id: string,
  policy: RecommendationPolicy,
): GeneratedRoutine {
  const targetSeconds = Math.max(60, Math.round(targetMinutes * 60))
  const maxPerExercise = Math.max(
    90,
    Math.round(targetSeconds * policy.maxExerciseShare),
  )
  const items: RoutineItem[] = []
  let seconds = 0

  for (const exercise of pool) {
    if (items.length >= policy.maxExercises) break
    const scaled = scalePrescription(
      exercise.defaultPrescription,
      volumeMultiplier,
    )
    const prescription = scaleToBudget(scaled, maxPerExercise)
    const itemSeconds = estimatePrescriptionSeconds(prescription)
    // No añadir un ejercicio que dispare el tiempo (salvo el mínimo).
    if (
      items.length >= policy.minExercises &&
      seconds + itemSeconds > targetSeconds * 1.15
    ) {
      break
    }
    items.push({ kind: 'exercise', exerciseId: exercise.id, prescription })
    seconds += itemSeconds
    // Suficientes ejercicios y tiempo cubierto: rutina completa.
    if (items.length >= policy.minExercises && seconds >= targetSeconds * 0.9) {
      break
    }
  }

  return {
    id,
    titleKey,
    items,
    estimatedMinutes: Math.max(1, Math.round(seconds / 60)),
    origin: 'generated',
  }
}

type CheckInTrend = {
  persistentPain: boolean
  persistentFatigue: boolean
  samples: number
}

/**
 * Tendencia reciente de check-ins. Si el dolor o la fatiga se mantienen altos
 * varios días, la sesión se modera aunque hoy el semáforo sea verde.
 */
function analyzeCheckInTrend(
  checkIns: DailyCheckIn[],
  now: Date,
  currentId: string,
  policy: RecommendationPolicy,
): CheckInTrend {
  const since = new Date(now)
  since.setDate(since.getDate() - (policy.trendDays - 1))
  const sinceKey = dayKey(since)
  const recent = dailyCheckIns(checkIns).filter(
    (checkIn) =>
      checkIn.id !== currentId &&
      dayKey(new Date(checkIn.createdAt)) >= sinceKey,
  )
  const samples = recent.length
  if (samples < policy.trendMinSamples) {
    return { persistentPain: false, persistentFatigue: false, samples }
  }
  const avgPain = recent.reduce((total, item) => total + item.pain, 0) / samples
  const avgFatigue =
    recent.reduce((total, item) => total + item.fatigue, 0) / samples
  return {
    persistentPain: avgPain >= policy.trendPainThreshold,
    persistentFatigue: avgFatigue >= policy.trendFatigueThreshold,
    samples,
  }
}

/** Regiones y métodos que cubre una rutina, para comparar enfoques. */
function routineTraits(
  items: RoutineItem[],
  catalog: RecommendationCatalog,
): { regions: Set<BodyRegion>; methods: Set<Method> } {
  const byId = new Map(
    catalog.exercises.map((exercise) => [exercise.id, exercise]),
  )
  const regions = new Set<BodyRegion>()
  const methods = new Set<Method>()
  for (const item of items) {
    if (item.kind !== 'exercise') continue
    const exercise = byId.get(item.exerciseId)
    if (!exercise) continue
    for (const region of exercise.regions) regions.add(region)
    for (const method of exercise.methods) methods.add(method)
  }
  return { regions, methods }
}

/** Proporción de valores de `a` que también están en `b` (0–1). */
function overlapRatio<T>(a: Set<T>, b: Set<T>): number {
  if (a.size === 0) return 0
  let shared = 0
  for (const value of a) {
    if (b.has(value)) shared += 1
  }
  return shared / a.size
}

/**
 * Etiqueta una alternativa según su relación real con la principal: si es más
 * corta y/o si aporta zonas o métodos que la principal no trabaja (otro enfoque).
 */
function alternativeTitleKey(
  alternative: GeneratedRoutine,
  primary: GeneratedRoutine,
  catalog: RecommendationCatalog,
): string {
  const primaryTraits = routineTraits(primary.items, catalog)
  const traits = routineTraits(alternative.items, catalog)
  const newTraitShare =
    (1 -
      overlapRatio(traits.regions, primaryTraits.regions) +
      (1 - overlapRatio(traits.methods, primaryTraits.methods))) /
    2
  const shorter = alternative.estimatedMinutes <= primary.estimatedMinutes - 2
  const different = newTraitShare >= 0.3

  if (shorter && different) {
    return 'recommendation.routine.alternativeShorterDifferent'
  }
  if (shorter) return 'recommendation.routine.alternativeShorter'
  if (different) return 'recommendation.routine.alternativeDifferent'
  return 'recommendation.routine.alternative'
}

/**
 * Motor de recomendación determinista y explicable. Es una función pura: no
 * conoce React, almacenamiento ni el contenido (se inyecta como catálogo).
 */
export function generateRecommendation(
  input: RecommendationInput,
  catalog: RecommendationCatalog,
  policy: RecommendationPolicy = DEFAULT_RECOMMENDATION_POLICY,
  safetyPolicy: SafetyPolicy = DEFAULT_SAFETY_POLICY,
): Recommendation {
  const {
    checkIn,
    profile,
    recentSessions = [],
    recentCheckIns = [],
    restrictions = [],
    now,
  } = input

  // 1. Banderas rojas: nunca se prescribe rutina.
  if (checkIn.redFlags.length > 0) {
    return {
      status: 'stop',
      alternatives: [],
      reasons: [{ key: 'recommendation.reason.redFlag' }],
      excludedMethods: [],
      safetyMessageKey: 'recommendation.safety.stop',
    }
  }

  // 2. Semáforo de autoregulación.
  const readiness = computeReadiness(
    { pain: checkIn.pain, fatigue: checkIn.fatigue, hasRedFlag: false },
    safetyPolicy,
  )
  if (readiness === 'red') {
    return {
      status: 'stop',
      alternatives: [],
      reasons: [{ key: 'recommendation.reason.red' }],
      excludedMethods: [],
      safetyMessageKey: 'recommendation.safety.stop',
    }
  }

  // 2b. Tendencia de los últimos días: modera aunque hoy sea verde.
  const trend = analyzeCheckInTrend(recentCheckIns, now, checkIn.id, policy)
  const cautious =
    readiness === 'amber' || trend.persistentPain || trend.persistentFatigue

  const hour = now.getHours()
  const isNight = hour >= policy.nightHourStart || hour < policy.nightHourEnd
  const activity = checkIn.nextActivity
  const imminent =
    activity !== undefined &&
    activity.startsInMinutes <= policy.imminentActivityMinutes
  const isCombat = activity ? policy.combatKinds.includes(activity.kind) : false
  const weekday = weekdayOf(now)
  const isDoubleDay = profile.doubleDays.includes(weekday)

  const reasons: RecommendationReason[] = []
  const excluded = new Map<Method, string>()

  // 3-5. Demanda inmediata y exclusión de fatiga contraproducente.
  if (imminent && isCombat) {
    excluded.set('pnf', 'recommendation.excludedReason.combatSoon')
    excluded.set('eccentric', 'recommendation.excludedReason.combatSoon')
    reasons.push({ key: 'recommendation.reason.imminentActivity' })
  }
  if (activity?.kind === 'hiking') {
    excluded.set('eccentric', 'recommendation.excludedReason.hiking')
  }
  if (
    checkIn.domsRegions.includes('ankle-foot') &&
    activity?.kind === 'hiking'
  ) {
    excluded.set('eccentric', 'recommendation.excludedReason.calfDomsHiking')
  }
  if (checkIn.domsRegions.length > 0 && !excluded.has('eccentric')) {
    excluded.set('eccentric', 'recommendation.excludedReason.domsEccentric')
  }
  if (isNight && !activity) {
    excluded.set('eccentric', 'recommendation.excludedReason.night')
    excluded.set('loaded-rom', 'recommendation.excludedReason.night')
    reasons.push({ key: 'recommendation.reason.night' })
  }
  if (cautious) {
    if (!excluded.has('eccentric')) {
      excluded.set(
        'eccentric',
        readiness === 'amber'
          ? 'recommendation.excludedReason.amber'
          : 'recommendation.excludedReason.persistent',
      )
    }
    reasons.push({ key: 'recommendation.reason.amber' })
  } else {
    reasons.push({ key: 'recommendation.reason.green' })
  }
  if (trend.persistentPain) {
    reasons.push({
      key: 'recommendation.reason.persistentPain',
      params: { days: trend.samples },
    })
  }
  if (trend.persistentFatigue) {
    reasons.push({
      key: 'recommendation.reason.persistentFatigue',
      params: { days: trend.samples },
    })
  }
  if (isDoubleDay) reasons.push({ key: 'recommendation.reason.doubleDay' })

  // 6. Un objetivo primario y, como mucho, uno secundario.
  const primaryGoal = pickPrimaryGoal(profile, activity, isNight)
  const secondaryGoal = profile.goals.find((goal) => goal !== primaryGoal)

  const targetRegions = new Set<BodyRegion>([
    ...(activity ? (ACTIVITY_REGIONS[activity.kind] ?? []) : []),
    ...GOAL_REGIONS[primaryGoal],
    ...(secondaryGoal ? GOAL_REGIONS[secondaryGoal] : []),
  ])
  const targetTiming: Timing = activity
    ? (ACTIVITY_TIMING[activity.kind] ?? 'dedicated')
    : isNight
      ? 'night'
      : hour < 11
        ? 'morning'
        : 'dedicated'
  const targetMethods: Method[] = isNight
    ? NIGHT_METHODS
    : imminent && isCombat
      ? DYNAMIC_METHODS
      : GENERAL_METHODS

  // Carga reciente.
  const recentLoad = collectRecentLoad(
    recentSessions,
    catalog,
    now,
    policy.recentLoadHours,
  )
  if (recentLoad.regions.size > 0 && !isNight) {
    reasons.push({ key: 'recommendation.reason.recentLoad' })
  }
  if (
    recentLoad.methods.has('eccentric') &&
    intersects(recentLoad.regions, [...targetRegions]) &&
    !excluded.has('eccentric')
  ) {
    excluded.set('eccentric', 'recommendation.excludedReason.recentLoad')
  }

  const restrictedRegions = new Set(restrictions.map((item) => item.region))
  const availableEquipment = new Set(profile.equipment)

  // 7. Filtrar por método, restricciones, equipo y tiempo; y puntuar.
  const isAllowed = (exercise: Exercise): boolean => {
    if (exercise.methods.some((method) => excluded.has(method))) return false
    if (intersects(restrictedRegions, exercise.regions)) return false
    const required = exercise.equipment.filter((item) => item !== 'none')
    if (!required.every((item) => availableEquipment.has(item))) return false
    return true
  }

  const score = (exercise: Exercise): number => {
    let total = 0
    if (exercise.goals.includes(primaryGoal)) total += 4
    if (secondaryGoal && exercise.goals.includes(secondaryGoal)) total += 2
    if (intersects(targetRegions, exercise.regions)) total += 2
    if (exercise.timing.includes(targetTiming)) total += 2
    if (exercise.methods.some((method) => targetMethods.includes(method))) {
      total += 2
    }
    if (intersects(new Set(profile.sensitiveRegions), exercise.regions)) {
      total += 1
    }
    return total
  }

  const pool = catalog.exercises
    .filter(isAllowed)
    .map((exercise) => ({ exercise, score: score(exercise) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.exercise.id.localeCompare(b.exercise.id),
    )
    .map((entry) => entry.exercise)

  // 9. Validar tiempo disponible.
  if (checkIn.availableMinutes < policy.minRoutineMinutes) {
    return {
      status: 'modify',
      alternatives: [],
      reasons: [...reasons, { key: 'recommendation.reason.notEnoughTime' }],
      excludedMethods: toExcludedMethods(excluded),
    }
  }

  // 8. Ajustar volumen por dolor/fatiga.
  const volumeMultiplier = cautious ? policy.amberVolumeMultiplier : 1

  let targetMinutes = Math.min(
    checkIn.availableMinutes,
    profile.preferredSessionMinutes,
  )
  if (imminent && (isCombat || activity?.kind === 'crossfit')) {
    targetMinutes = Math.min(targetMinutes, 10)
  }
  if (isDoubleDay) targetMinutes = Math.min(targetMinutes, 8)
  if (isNight && !activity) targetMinutes = Math.min(targetMinutes, 10)
  targetMinutes = Math.max(
    Math.min(targetMinutes, checkIn.availableMinutes),
    Math.min(policy.minRoutineMinutes, checkIn.availableMinutes),
  )

  const primary = buildGeneratedRoutine(
    pool,
    targetMinutes,
    volumeMultiplier,
    'recommendation.routine.primary',
    'generated-primary',
    policy,
  )

  const primaryIds = new Set(
    primary.items
      .filter((item) => item.kind === 'exercise')
      .map((item) => item.exerciseId),
  )
  const alternatives: GeneratedRoutine[] = []
  const usedIds = new Set(primaryIds)

  const addAlternative = (id: string, candidateMinutes: number): void => {
    const candidatePool = pool.filter((exercise) => !usedIds.has(exercise.id))
    if (candidatePool.length < policy.minExercises) return
    const routine = buildGeneratedRoutine(
      candidatePool,
      Math.max(policy.minRoutineMinutes, candidateMinutes),
      volumeMultiplier,
      'recommendation.routine.alternative',
      id,
      policy,
    )
    const count = routine.items.filter(
      (item) => item.kind === 'exercise',
    ).length
    if (count < policy.minExercises) return
    routine.titleKey = alternativeTitleKey(routine, primary, catalog)
    alternatives.push(routine)
    for (const item of routine.items) {
      if (item.kind === 'exercise') usedIds.add(item.exerciseId)
    }
  }

  if (policy.maxAlternatives > 0) {
    addAlternative('generated-alt-1', targetMinutes - 3)
  }
  if (policy.maxAlternatives > 1) {
    addAlternative('generated-alt-2', targetMinutes - 6)
  }

  reasons.push({
    key: 'recommendation.reason.duration',
    params: { minutes: Math.round(targetMinutes) },
  })

  // 10. Explicar la selección.
  return {
    status: cautious ? 'modify' : 'ready',
    primary: primary.items.length > 0 ? primary : undefined,
    alternatives,
    reasons,
    excludedMethods: toExcludedMethods(excluded),
  }
}

function toExcludedMethods(excluded: Map<Method, string>): ExcludedMethod[] {
  return [...excluded.entries()].map(([method, reasonKey]) => ({
    method,
    reasonKey,
  }))
}

function pickPrimaryGoal(
  profile: UserProfile,
  activity: NonNullable<DailyCheckIn['nextActivity']> | undefined,
  isNight: boolean,
): Goal {
  const preferred: Goal[] = activity
    ? activity.kind === 'kickboxing' || activity.kind === 'mma'
      ? ['adductor-length', 'hip-rotation', 'ankle-dorsiflexion']
      : activity.kind === 'crossfit'
        ? ['thoracic-extension', 'shoulder-flexion', 'scapular-control']
        : ['ankle-dorsiflexion', 'hip-rotation', 'knee-control']
    : isNight
      ? ['recovery', 'general-mobility']
      : []

  for (const goal of preferred) {
    if (profile.goals.includes(goal)) return goal
  }
  return profile.goals[0] ?? (isNight ? 'recovery' : 'general-mobility')
}
