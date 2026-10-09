import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise, Prescription } from '../exercise/types'
import type { UserProfile, Weekday } from '../profile/types'
import type { RoutineItem } from '../routine/types'
import { DEFAULT_SAFETY_POLICY, type SafetyPolicy } from '../safety/types'
import { computeReadiness } from '../safety/readiness'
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

function buildGeneratedRoutine(
  pool: Exercise[],
  targetMinutes: number,
  volumeMultiplier: number,
  titleKey: string,
  id: string,
): GeneratedRoutine {
  const items: RoutineItem[] = []
  let seconds = 0
  const limit = targetMinutes * 60

  for (const exercise of pool) {
    const prescription = scalePrescription(
      exercise.defaultPrescription,
      volumeMultiplier,
    )
    const itemSeconds = estimatePrescriptionSeconds(prescription)
    if (seconds + itemSeconds > limit && items.length >= 1) break
    items.push({ kind: 'exercise', exerciseId: exercise.id, prescription })
    seconds += itemSeconds
    if (seconds >= limit) break
  }

  return {
    id,
    titleKey,
    items,
    estimatedMinutes: Math.max(1, Math.round(seconds / 60)),
    origin: 'generated',
  }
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
    excluded.set('pnf', 'recommendation.excluded.combatSoon')
    excluded.set('eccentric', 'recommendation.excluded.combatSoon')
    reasons.push({ key: 'recommendation.reason.imminentActivity' })
  }
  if (activity?.kind === 'hiking') {
    excluded.set('eccentric', 'recommendation.excluded.hiking')
  }
  if (
    checkIn.domsRegions.includes('ankle-foot') &&
    activity?.kind === 'hiking'
  ) {
    excluded.set('eccentric', 'recommendation.excluded.calfDomsHiking')
  }
  if (checkIn.domsRegions.length > 0 && !excluded.has('eccentric')) {
    excluded.set('eccentric', 'recommendation.excluded.domsEccentric')
  }
  if (isNight && !activity) {
    excluded.set('eccentric', 'recommendation.excluded.night')
    excluded.set('loaded-rom', 'recommendation.excluded.night')
    reasons.push({ key: 'recommendation.reason.night' })
  }
  if (readiness === 'amber') {
    if (!excluded.has('eccentric')) {
      excluded.set('eccentric', 'recommendation.excluded.amber')
    }
    reasons.push({ key: 'recommendation.reason.amber' })
  } else {
    reasons.push({ key: 'recommendation.reason.green' })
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
    excluded.set('eccentric', 'recommendation.excluded.recentLoad')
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
  const volumeMultiplier =
    readiness === 'amber' ? policy.amberVolumeMultiplier : 1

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
  )

  const primaryIds = new Set(
    primary.items
      .filter((item) => item.kind === 'exercise')
      .map((item) => item.exerciseId),
  )
  const remaining = pool.filter((exercise) => !primaryIds.has(exercise.id))
  const alternatives: GeneratedRoutine[] = []
  if (remaining.length > 0 && policy.maxAlternatives > 0) {
    alternatives.push(
      buildGeneratedRoutine(
        remaining,
        Math.max(policy.minRoutineMinutes, targetMinutes - 3),
        volumeMultiplier,
        'recommendation.routine.alternative1',
        'generated-alt-1',
      ),
    )
  }
  if (remaining.length > 3 && policy.maxAlternatives > 1) {
    const altIds = new Set(
      alternatives[0]?.items
        .filter((item) => item.kind === 'exercise')
        .map((item) => item.exerciseId) ?? [],
    )
    const thirdPool = remaining.filter((exercise) => !altIds.has(exercise.id))
    if (thirdPool.length > 0) {
      alternatives.push(
        buildGeneratedRoutine(
          thirdPool,
          Math.max(policy.minRoutineMinutes, targetMinutes - 6),
          volumeMultiplier,
          'recommendation.routine.alternative2',
          'generated-alt-2',
        ),
      )
    }
  }

  reasons.push({
    key: 'recommendation.reason.duration',
    params: { minutes: Math.round(targetMinutes) },
  })

  // 10. Explicar la selección.
  return {
    status: readiness === 'amber' ? 'modify' : 'ready',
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
