import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise, Prescription } from '../exercise/types'
import type { UserProfile, Weekday } from '../profile/types'
import type { RoutineItem } from '../routine/types'
import { DEFAULT_SAFETY_POLICY, type SafetyPolicy } from '../safety/types'
import { computeReadiness } from '../safety/readiness'
import { hasBlockingPainFlag } from '../safety/pain'
import { dailyCheckIns, dayKey } from '../session/checkin'
import type { DailyCheckIn, SessionLog } from '../session/types'
import type {
  BodyRegion,
  Goal,
  Method,
  Movement,
  Timing,
} from '../shared/taxonomy'
import {
  activeRestrictions,
  restrictionStrategy,
} from '../profile/restrictions'
import {
  buildRecommendationContext,
  type MobilityMoment,
  type RecommendationContext,
} from './context'
import {
  combineSportDemands,
  deriveUserSportProfiles,
  sportCatalog as defaultSportCatalog,
  sportForActivity,
  topRegions,
  type MovementAction,
  type SessionPhase,
  type SportCatalog,
  type SportProfile,
} from '../sports'
import {
  DEFAULT_RECOMMENDATION_POLICY,
  type RecommendationPolicy,
} from './policy'
import { GOAL_REGIONS } from './goal-regions'
import { matchRoutineTemplate } from './template'
import { DEFAULT_SCORING_WEIGHTS, type ScoringWeights } from './weights'
import type {
  CandidateTrace,
  ExcludedMethod,
  GeneratedRoutine,
  Recommendation,
  RecommendationCatalog,
  RecommendationInput,
  RecommendationReason,
  ScoreContribution,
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

/**
 * Traduce una región demandada a un objetivo declarado. Permite elegir el
 * objetivo primario a partir del catálogo sin enumerar deportes.
 */
const REGION_GOALS: [BodyRegion, Goal][] = [
  ['hip-adductors', 'adductor-length'],
  ['thoracic-spine', 'thoracic-extension'],
  ['shoulder-scapula', 'shoulder-flexion'],
  ['ankle-foot', 'ankle-dorsiflexion'],
  ['knee', 'knee-control'],
  ['neck', 'neck-control'],
  ['wrist-elbow', 'wrist-extension'],
  ['full-body', 'general-mobility'],
]

const NIGHT_METHODS: Method[] = ['static', 'breathing', 'car']
const DYNAMIC_METHODS: Method[] = ['dynamic', 'car']
const GENERAL_METHODS: Method[] = ['dynamic', 'car', 'loaded-rom']

/** Métodos que cargan de forma intensa una región (a dosificar con agujetas). */
const HEAVY_LOCAL_METHODS: Method[] = [
  'eccentric',
  'loaded-rom',
  'loaded-stretch',
]

// Secuencias contextuales por momento (RAMP para preentreno; baja activación de
// noche). Los ejercicios sin fase se tratan como trabajo principal.
const PRE_ORDER: SessionPhase[] = [
  'raise',
  'activate',
  'mobilise',
  'potentiate',
  'main',
  'cooldown',
  'recovery',
]
const MORNING_ORDER: SessionPhase[] = [
  'raise',
  'mobilise',
  'activate',
  'main',
  'potentiate',
  'cooldown',
  'recovery',
]
const NIGHT_ORDER: SessionPhase[] = [
  'recovery',
  'cooldown',
  'mobilise',
  'main',
  'raise',
  'activate',
  'potentiate',
]
const DEDICATED_ORDER: SessionPhase[] = [
  'raise',
  'mobilise',
  'activate',
  'potentiate',
  'main',
  'cooldown',
  'recovery',
]

function phaseOrderFor(moment: MobilityMoment): SessionPhase[] {
  if (moment === 'pre-workout') return PRE_ORDER
  if (moment === 'evening') return NIGHT_ORDER
  if (moment === 'morning') return MORNING_ORDER
  return DEDICATED_ORDER
}

/** Posición de un ejercicio en la secuencia contextual (menor = antes). */
function phaseRankOf(exercise: Exercise, order: SessionPhase[]): number {
  let rank = order.indexOf('main')
  for (const phase of exercise.phases ?? []) {
    const candidate = order.indexOf(phase)
    if (candidate >= 0 && candidate < rank) rank = candidate
  }
  return rank
}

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

function topRegionsOfProfile(
  profile: SportProfile,
  policy: RecommendationPolicy,
): BodyRegion[] {
  return topRegions(
    {
      regions: profile.regionDemands,
      capacities: {},
      actions: {},
      sessionTypes: profile.sessionTypes,
      loadSignals: profile.loadSignals,
    },
    policy.topRegionsLimit,
    policy.topRegionsThreshold,
  )
}

/** ¿La actividad se comporta como combate (para reglas inmediatas)? */
function isCombatSport(profile: SportProfile | undefined): boolean {
  return profile?.family === 'combat'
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
      // Un item saltado (o sin series completadas) no cuenta como carga.
      if (item.skipped || item.completedSets <= 0) continue
      const exercise = byId.get(item.exerciseId)
      if (!exercise) continue
      for (const region of exercise.regions) regions.add(region)
      for (const method of exercise.methods) methods.add(method)
    }
  }

  return { regions, methods }
}

/**
 * Tolerancia histórica: ejercicios que el usuario salta de forma recurrente
 * (señal de que no le encajan). Se penalizan en el scoring, sin excluirlos.
 */
function analyzeTolerance(
  sessions: SessionLog[],
  now: Date,
  policy: RecommendationPolicy,
): Set<string> {
  const since = now.getTime() - policy.toleranceWindowDays * 86_400_000
  const appearances = new Map<string, { total: number; skipped: number }>()
  for (const session of sessions) {
    if (new Date(session.startedAt).getTime() < since) continue
    for (const item of session.completedItems) {
      const entry = appearances.get(item.exerciseId) ?? {
        total: 0,
        skipped: 0,
      }
      entry.total += 1
      if (item.skipped || item.completedSets <= 0) entry.skipped += 1
      appearances.set(item.exerciseId, entry)
    }
  }
  const disliked = new Set<string>()
  for (const [id, entry] of appearances) {
    if (
      entry.total >= policy.toleranceMinSamples &&
      entry.skipped / entry.total >= policy.toleranceSkipThreshold
    ) {
      disliked.add(id)
    }
  }
  return disliked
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
 * garantiza un mínimo de ejercicios y para al cubrir el tiempo objetivo. Si se
 * indica `phaseOrder`, reordena los items por fase de sesión (secuencia
 * contextual).
 */
function buildGeneratedRoutine(
  pool: Exercise[],
  targetMinutes: number,
  volumeMultiplier: number,
  titleKey: string,
  id: string,
  policy: RecommendationPolicy,
  phaseOrder?: SessionPhase[],
): GeneratedRoutine {
  const targetSeconds = Math.max(60, Math.round(targetMinutes * 60))
  const maxPerExercise = Math.max(
    policy.minExerciseSeconds,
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
      seconds + itemSeconds > targetSeconds * policy.routineOverflowFactor
    ) {
      break
    }
    items.push({ kind: 'exercise', exerciseId: exercise.id, prescription })
    seconds += itemSeconds
    // Suficientes ejercicios y tiempo cubierto: rutina completa.
    if (
      items.length >= policy.minExercises &&
      seconds >= targetSeconds * policy.routineFillFactor
    ) {
      break
    }
  }

  if (phaseOrder) {
    const byId = new Map(pool.map((exercise) => [exercise.id, exercise]))
    items.sort((a, b) => {
      const exerciseA =
        a.kind === 'exercise' ? byId.get(a.exerciseId) : undefined
      const exerciseB =
        b.kind === 'exercise' ? byId.get(b.exerciseId) : undefined
      const rankA = exerciseA ? phaseRankOf(exerciseA, phaseOrder) : 0
      const rankB = exerciseB ? phaseRankOf(exerciseB, phaseOrder) : 0
      return rankA - rankB
    })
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

function pickPrimaryGoal(
  profile: UserProfile,
  activityRegions: BodyRegion[],
  isNight: boolean,
): Goal {
  if (activityRegions.length > 0) {
    for (const region of activityRegions) {
      const goal = REGION_GOALS.find(([candidate]) => candidate === region)?.[1]
      if (goal && profile.goals.includes(goal)) return goal
    }
  }
  if (isNight) {
    if (profile.goals.includes('recovery')) return 'recovery'
    if (profile.goals.includes('general-mobility')) return 'general-mobility'
  }
  return profile.goals[0] ?? (isNight ? 'recovery' : 'general-mobility')
}

type ScoreContext = {
  weights: ScoringWeights
  policy: RecommendationPolicy
  primaryGoal: Goal
  secondaryGoal?: Goal
  targetMethods: Method[]
  targetTiming: Timing
  activityRegions: Set<BodyRegion>
  combinedRegions: Partial<Record<BodyRegion, number>>
  userNeedRegions: Set<BodyRegion>
  regionalStiffness: Partial<Record<BodyRegion, number>>
  regionalSoreness: Partial<Record<BodyRegion, number>>
  recentLoad: { regions: Set<BodyRegion>; methods: Set<Method> }
  disliked: Set<string>
  /** Regiones ya cubiertas por el plan a largo plazo (a complementar). */
  focusRegions: Set<BodyRegion>
  /** Rigidez general normalizada (0–1); 0 si está por debajo del umbral. */
  globalStiffness: number
}

/**
 * Movimientos **balísticos/de impacto** que conviene excluir del trabajo sobre
 * una zona con dolor (saltos, aterrizajes, cambios de dirección, sprints,
 * golpeos). El filtro es suave: solo se activa con la zona marcada y ese día.
 */
const BALLISTIC_MOVEMENTS: Movement[] = ['jump']
const BALLISTIC_ACTIONS: MovementAction[] = [
  'jump',
  'landing',
  'change-of-direction',
  'sprint',
  'kick',
  'strike',
  'throw',
  'swing',
]

function isBallistic(exercise: Exercise): boolean {
  if (exercise.impact === 'moderate' || exercise.impact === 'high') return true
  if (
    exercise.movements.some((movement) =>
      BALLISTIC_MOVEMENTS.includes(movement),
    )
  ) {
    return true
  }
  return (exercise.actions ?? []).some((action) =>
    BALLISTIC_ACTIONS.includes(action),
  )
}

/** Métodos que movilizan/estiramiento y ayudan con la rigidez general. */
const MOBILITY_METHODS: Method[] = [
  'static',
  'dynamic',
  'loaded-rom',
  'loaded-stretch',
  'car',
  'foam-rolling',
  'breathing',
]

function maxRegionValue(
  regions: readonly BodyRegion[],
  values: Partial<Record<BodyRegion, number>>,
): number {
  let max = 0
  for (const region of regions) max = Math.max(max, values[region] ?? 0)
  return max
}

/** Normaliza un mapa regional 0–5 a 0–1. */
function normalizeRegional(
  values: Partial<Record<BodyRegion, number>>,
): Partial<Record<BodyRegion, number>> {
  const normalized: Partial<Record<BodyRegion, number>> = {}
  for (const [region, value] of Object.entries(values)) {
    normalized[region as BodyRegion] = (value ?? 0) / 5
  }
  return normalized
}

type Evaluation = {
  score: number
  contributions: ScoreContribution[]
}

/**
 * Puntúa un ejercicio como combinación ponderada de coincidencias y devuelve
 * las contribuciones (traza). Todos los términos son 0–1; los pesos viven en
 * `weights.ts` y los umbrales en la política. El resultado solo ordena.
 */
function scoreExercise(exercise: Exercise, context: ScoreContext): Evaluation {
  const {
    weights,
    policy,
    primaryGoal,
    secondaryGoal,
    targetMethods,
    targetTiming,
    activityRegions,
    combinedRegions,
    userNeedRegions,
    regionalStiffness,
    regionalSoreness,
    recentLoad,
    disliked,
    focusRegions,
    globalStiffness,
  } = context

  const contributions: ScoreContribution[] = []
  const add = (
    signal: ScoreContribution['signal'],
    delta: number,
    evidenceLevel: ScoreContribution['evidenceLevel'],
  ) => {
    if (delta !== 0) {
      contributions.push({
        signal,
        delta,
        reasonKey: `recommendation.trace.${signal}`,
        evidenceLevel,
      })
    }
  }

  const goalMatch = exercise.goals.includes(primaryGoal)
    ? 1
    : secondaryGoal && exercise.goals.includes(secondaryGoal)
      ? 0.5
      : 0
  const nextSessionMatch = intersects(activityRegions, exercise.regions) ? 1 : 0

  let sportDemandMatch = 0
  for (const region of exercise.regions) {
    sportDemandMatch = Math.max(sportDemandMatch, combinedRegions[region] ?? 0)
  }

  const phaseFit =
    exercise.methods.some((method) => targetMethods.includes(method)) ||
    exercise.timing.includes(targetTiming)
      ? 1
      : 0

  const userNeedMatch = intersects(userNeedRegions, exercise.regions) ? 1 : 0

  const isRecent =
    intersects(recentLoad.regions, exercise.regions) ||
    exercise.methods.some((method) => recentLoad.methods.has(method))
  const noveltyWithoutRandomness = isRecent ? 0.3 : 1

  const preferenceAndAdherence = 1
  const requiredEquipment = exercise.equipment.filter((item) => item !== 'none')
  const equipmentAndEnvironmentFit = requiredEquipment.length === 0 ? 1 : 0.8

  const stiffness = maxRegionValue(exercise.regions, regionalStiffness)
  const soreness = maxRegionValue(exercise.regions, regionalSoreness)
  const sorenessPenalty =
    soreness >= policy.sorenessHeavyThreshold &&
    exercise.methods.some((method) => HEAVY_LOCAL_METHODS.includes(method))
      ? policy.sorenessHeavyPenalty
      : 0

  add('sportDemand', weights.sportDemandMatch * sportDemandMatch, 'moderate')
  add('nextSession', weights.nextSessionMatch * nextSessionMatch, 'moderate')
  add('userNeed', weights.userNeedMatch * userNeedMatch, 'limited')
  add('goal', weights.goalMatch * goalMatch, 'expert-consensus')
  add('phase', weights.phaseFit * phaseFit, 'expert-consensus')
  add(
    'preference',
    weights.preferenceAndAdherence * preferenceAndAdherence,
    'expert-consensus',
  )
  add(
    'novelty',
    weights.noveltyWithoutRandomness * noveltyWithoutRandomness,
    'limited',
  )
  add(
    'equipment',
    weights.equipmentAndEnvironmentFit * equipmentAndEnvironmentFit,
    'expert-consensus',
  )
  add(
    'stiffness',
    weights.userNeedMatch * policy.stiffnessScoreWeight * stiffness,
    'limited',
  )
  add(
    'soreness',
    -(weights.userNeedMatch * policy.sorenessScoreWeight * soreness) -
      sorenessPenalty,
    'limited',
  )
  if (disliked.has(exercise.id)) {
    add('tolerance', -policy.dislikedExercisePenalty, 'limited')
  }
  // Complemento: el foco del plan a largo plazo ya se trabaja aparte, así que
  // aquí se modera para dar espacio al resto del cuerpo.
  if (focusRegions.size > 0 && intersects(focusRegions, exercise.regions)) {
    add('complement', -policy.complementPenalty, 'expert-consensus')
  }
  // Rigidez general: prioriza movilidad/estiramiento frente a trabajo intenso.
  if (
    globalStiffness > 0 &&
    exercise.methods.some((method) => MOBILITY_METHODS.includes(method))
  ) {
    add(
      'stiffness',
      policy.stiffnessMobilityWeight * globalStiffness,
      'limited',
    )
  }

  const score = contributions.reduce((total, item) => total + item.delta, 0)
  return { score, contributions }
}

/**
 * Motor de recomendación determinista, multideporte y explicable. Es una
 * función pura: no conoce React, almacenamiento ni el contenido (se inyecta
 * como catálogo). El catálogo deportivo también se inyecta, de modo que
 * **añadir un deporte no requiere tocar este archivo**.
 *
 * Pipeline: gates de seguridad → objetivo → demanda → elegibilidad → scoring →
 * dosificación → composición → alternativas → explicación (con traza).
 */
export function generateRecommendation(
  input: RecommendationInput,
  catalog: RecommendationCatalog,
  policy: RecommendationPolicy = DEFAULT_RECOMMENDATION_POLICY,
  safetyPolicy: SafetyPolicy = DEFAULT_SAFETY_POLICY,
  sports: SportCatalog = defaultSportCatalog,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): Recommendation {
  const {
    checkIn,
    profile,
    recentSessions = [],
    recentCheckIns = [],
    restrictions = [],
    focusRegions: inputFocusRegions = [],
    now,
  } = input

  const hour = now.getHours()
  const isNight = hour >= policy.nightHourStart || hour < policy.nightHourEnd
  const activity = checkIn.nextActivity
  const imminent =
    activity !== undefined &&
    activity.startsInMinutes <= policy.imminentActivityMinutes

  const stop = (reasonKey: string): Recommendation => ({
    status: 'stop',
    alternatives: [],
    reasons: [{ key: reasonKey }],
    excludedMethods: [],
    safetyMessageKey: 'recommendation.safety.stop',
  })

  // Gate 1. Banderas rojas estructuradas: nunca se prescribe rutina.
  const context: RecommendationContext = buildRecommendationContext(
    checkIn,
    now,
    {
      imminent,
      nightHourStart: policy.nightHourStart,
      nightHourEnd: policy.nightHourEnd,
    },
  )
  if (hasBlockingPainFlag(context.painFlags)) {
    return stop('recommendation.reason.redFlag')
  }

  // Gate 2. Semáforo de autoregulación.
  const readiness = computeReadiness(
    { pain: checkIn.pain, fatigue: checkIn.fatigue, hasRedFlag: false },
    safetyPolicy,
  )
  if (readiness === 'red') {
    return stop('recommendation.reason.red')
  }

  // 2b. Tendencia de los últimos días y energía/recuperación: moderan aunque
  // hoy el semáforo sea verde.
  const trend = analyzeCheckInTrend(recentCheckIns, now, checkIn.id, policy)
  const lowReadiness =
    (checkIn.energy ?? 3) <= policy.lowEnergyLevel ||
    (checkIn.recovery ?? 3) <= policy.lowRecoveryLevel
  const cautious =
    readiness === 'amber' ||
    trend.persistentPain ||
    trend.persistentFatigue ||
    lowReadiness

  const activitySport = sportForActivity(sports, activity?.kind)
  const isCombat = isCombatSport(activitySport)
  const activityRegions = activitySport
    ? topRegionsOfProfile(activitySport, policy)
    : []
  const weekday = weekdayOf(now)
  const isDoubleDay = profile.doubleDays.includes(weekday)

  const reasons: RecommendationReason[] = []
  const excluded = new Map<Method, string>()

  // Gate 4-5. Demanda inmediata y exclusión de fatiga contraproducente.
  for (const rule of activitySport?.preSessionRules ?? []) {
    if (rule.when === 'imminent' && !imminent) continue
    for (const method of rule.excludeMethods) {
      excluded.set(method as Method, rule.reasonKey)
    }
  }
  if (imminent) {
    reasons.push({ key: 'recommendation.reason.imminentActivity' })
  }
  if (
    checkIn.domsRegions.includes('ankle-foot') &&
    activitySport?.preSessionRules?.some((rule) =>
      rule.excludeMethods.includes('eccentric'),
    )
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
  if (lowReadiness) reasons.push({ key: 'recommendation.reason.lowReadiness' })
  if (isDoubleDay) reasons.push({ key: 'recommendation.reason.doubleDay' })

  // 3. Un objetivo primario y, como mucho, uno secundario.
  const primaryGoal = pickPrimaryGoal(profile, activityRegions, isNight)
  const secondaryGoal = profile.goals.find((goal) => goal !== primaryGoal)

  // 4. Demanda combinada de los deportes seleccionados (no-secuencia).
  const userSports = deriveUserSportProfiles(profile, sports)
  const combined = combineSportDemands(userSports, sports)
  const nightWithoutActivity = isNight && !activity
  const combinedRegions = nightWithoutActivity ? {} : combined.regions
  const sportRegions = nightWithoutActivity
    ? []
    : topRegions(combined, policy.topRegionsLimit, policy.topRegionsThreshold)

  const targetRegions = new Set<BodyRegion>([
    ...activityRegions,
    ...sportRegions,
    ...GOAL_REGIONS[primaryGoal],
    ...(secondaryGoal ? GOAL_REGIONS[secondaryGoal] : []),
  ])
  const targetTiming: Timing = activitySport?.preferredTiming
    ? activitySport.preferredTiming
    : activity
      ? 'dedicated'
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

  // Tolerancia histórica: ejercicios que el usuario salta con frecuencia.
  const disliked = analyzeTolerance(recentSessions, now, policy)

  // Gate 3. Restricciones vigentes: `avoid` excluye la región; `reduce` solo
  // limita los métodos que cargan mucho esa zona.
  const activeRestrictionList = activeRestrictions(restrictions, now)
  const avoidRegions = new Set(
    activeRestrictionList
      .filter((item) => restrictionStrategy(item) === 'avoid')
      .map((item) => item.region),
  )
  const reduceRegions = new Set(
    activeRestrictionList
      .filter((item) => restrictionStrategy(item) === 'reduce')
      .map((item) => item.region),
  )
  if (avoidRegions.size > 0 || reduceRegions.size > 0) {
    reasons.push({ key: 'recommendation.reason.restriction' })
  }
  // Foco del plan a largo plazo (p. ej. un programa activo): se complementa.
  const focusRegions = new Set<BodyRegion>(inputFocusRegions)
  if (focusRegions.size > 0) {
    reasons.push({ key: 'recommendation.reason.programFocus' })
  }
  // Rigidez general: por encima del umbral, la sesión prioriza movilidad.
  const globalStiffness =
    checkIn.stiffness >= policy.stiffnessMobilityThreshold
      ? checkIn.stiffness / 10
      : 0
  if (globalStiffness > 0) {
    reasons.push({ key: 'recommendation.reason.stiffness' })
  }
  // Filtro suave por dolor: en las zonas marcadas se evitan los movimientos
  // balísticos/de impacto (saltos, cambios de dirección, golpeos) ese día.
  const painRegions = new Set<BodyRegion>(checkIn.painRegions)
  const painFilterActive =
    painRegions.size > 0 &&
    catalog.exercises.some(
      (exercise) =>
        intersects(painRegions, exercise.regions) && isBallistic(exercise),
    )
  if (painFilterActive) {
    reasons.push({ key: 'recommendation.reason.painFilter' })
  }
  // Gate 6. Equipo disponible.
  const availableEquipment = new Set(profile.equipment)

  // 5. Elegibilidad: método, restricciones y equipo.
  const exclusionReasonsFor = (exercise: Exercise): string[] => {
    const reasonsOut: string[] = []
    // Los duplicados documentados no compiten: se usa el canónico.
    if (exercise.duplicateOf) {
      reasonsOut.push('recommendation.exclusion.duplicate')
    }
    if (exercise.methods.some((method) => excluded.has(method))) {
      reasonsOut.push('recommendation.exclusion.method')
    }
    if (intersects(avoidRegions, exercise.regions)) {
      reasonsOut.push('recommendation.exclusion.region')
    }
    if (
      intersects(reduceRegions, exercise.regions) &&
      exercise.methods.some((method) => HEAVY_LOCAL_METHODS.includes(method))
    ) {
      reasonsOut.push('recommendation.exclusion.reduced')
    }
    // Zona con dolor + movimiento balístico/de impacto: fuera ese día.
    if (
      painFilterActive &&
      intersects(painRegions, exercise.regions) &&
      isBallistic(exercise)
    ) {
      reasonsOut.push('recommendation.exclusion.painImpact')
    }
    const required = exercise.equipment.filter((item) => item !== 'none')
    if (!required.every((item) => availableEquipment.has(item))) {
      reasonsOut.push('recommendation.exclusion.equipment')
    }
    return reasonsOut
  }

  const userNeedRegions = new Set<BodyRegion>([
    ...profile.sensitiveRegions,
    ...checkIn.painRegions,
    ...checkIn.domsRegions,
    ...(Object.keys(context.readiness.regional.stiffness) as BodyRegion[]),
  ])

  const scoreContext: ScoreContext = {
    weights,
    policy,
    primaryGoal,
    secondaryGoal,
    targetMethods,
    targetTiming,
    activityRegions: new Set(activityRegions),
    combinedRegions,
    userNeedRegions,
    regionalStiffness: normalizeRegional(context.readiness.regional.stiffness),
    regionalSoreness: normalizeRegional(context.readiness.regional.soreness),
    recentLoad,
    disliked,
    focusRegions,
    globalStiffness,
  }

  // 6. Scoring + elegibilidad con traza.
  const trace: CandidateTrace[] = catalog.exercises.map((exercise) => {
    const exclusionReasons = exclusionReasonsFor(exercise)
    const eligible = exclusionReasons.length === 0
    const evaluation = eligible
      ? scoreExercise(exercise, scoreContext)
      : { score: 0, contributions: [] }
    return {
      exerciseId: exercise.id,
      eligible,
      exclusionReasons,
      contributions: evaluation.contributions,
      finalScore: evaluation.score,
    }
  })

  const pool = trace
    .filter((entry) => entry.eligible && entry.finalScore > 0)
    .sort(
      (a, b) =>
        b.finalScore - a.finalScore || a.exerciseId.localeCompare(b.exerciseId),
    )
    .map((entry) => catalog.exercises.find((e) => e.id === entry.exerciseId))
    .filter((exercise): exercise is Exercise => exercise !== undefined)

  // 9. Validar tiempo disponible.
  if (checkIn.availableMinutes < policy.minRoutineMinutes) {
    return {
      status: 'modify',
      alternatives: [],
      reasons: [...reasons, { key: 'recommendation.reason.notEnoughTime' }],
      excludedMethods: toExcludedMethods(excluded),
      ...(policy.includeTrace ? { trace } : {}),
    }
  }

  // 7. Ajustar volumen por dolor/fatiga, nivel y temporada.
  const primaryUserSport =
    userSports.find((userSport) => userSport.priority === 'primary') ??
    userSports[0]
  const levelFactor = primaryUserSport
    ? policy.levelVolumeFactors[primaryUserSport.level]
    : 1
  const seasonFactor = primaryUserSport?.seasonPhase
    ? policy.seasonVolumeFactors[primaryUserSport.seasonPhase]
    : 1
  const volumeMultiplier =
    (cautious ? policy.amberVolumeMultiplier : 1) * levelFactor * seasonFactor

  let targetMinutes = Math.min(
    checkIn.availableMinutes,
    profile.preferredSessionMinutes,
  )
  const highIntensityStrength = activitySport?.family === 'strength'
  if (imminent && (isCombat || highIntensityStrength)) {
    targetMinutes = Math.min(targetMinutes, policy.imminentTargetMinutes)
  }
  if (isDoubleDay)
    targetMinutes = Math.min(targetMinutes, policy.doubleDayTargetMinutes)
  if (isNight && !activity)
    targetMinutes = Math.min(targetMinutes, policy.nightTargetMinutes)
  targetMinutes = Math.max(
    Math.min(targetMinutes, checkIn.availableMinutes),
    Math.min(policy.minRoutineMinutes, checkIn.availableMinutes),
  )

  const phaseOrder = phaseOrderFor(context.moment)
  const matchedTemplate = policy.preferTemplates
    ? matchRoutineTemplate({
        templates: catalog.routines,
        eligibleExerciseIds: new Set(pool.map((exercise) => exercise.id)),
        primaryGoal,
        targetRegions,
        targetMinutes,
        moment: context.moment,
        level: primaryUserSport?.level ?? 'intermediate',
        policy,
        hasActivity: Boolean(activitySport),
        preferredTemplateIds: new Set(activitySport?.defaultPlanIds ?? []),
      })
    : undefined
  const primary: GeneratedRoutine = matchedTemplate
    ? {
        id: `template-${matchedTemplate.id}`,
        titleKey: 'recommendation.routine.curated',
        title: matchedTemplate.name,
        items: matchedTemplate.items,
        estimatedMinutes: matchedTemplate.estimatedMinutes,
        origin: 'template',
        templateId: matchedTemplate.id,
      }
    : buildGeneratedRoutine(
        pool,
        targetMinutes,
        volumeMultiplier,
        'recommendation.routine.primary',
        'generated-primary',
        policy,
        phaseOrder,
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
      phaseOrder,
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
    addAlternative(
      'generated-alt-1',
      targetMinutes - policy.alternativeMinutesStep,
    )
  }
  if (policy.maxAlternatives > 1) {
    addAlternative(
      'generated-alt-2',
      targetMinutes - policy.alternativeMinutesStep * 2,
    )
  }

  reasons.push({
    key: 'recommendation.reason.duration',
    params: { minutes: Math.round(targetMinutes) },
  })

  // 8/10. Composición y explicación.
  return {
    status: cautious ? 'modify' : 'ready',
    primary: primary.items.length > 0 ? primary : undefined,
    alternatives,
    reasons,
    excludedMethods: toExcludedMethods(excluded),
    ...(policy.includeTrace ? { trace } : {}),
  }
}

function toExcludedMethods(excluded: Map<Method, string>): ExcludedMethod[] {
  return [...excluded.entries()].map(([method, reasonKey]) => ({
    method,
    reasonKey,
  }))
}
