import {
  estimatePrescriptionSeconds,
  scalePrescription,
} from '../exercise/prescription'
import type { MobilityTarget } from '../exercise/mobility'
import type { Exercise, Prescription } from '../exercise/types'
import {
  DEFAULT_SET_REST_SECONDS,
  type UserProfile,
  type Weekday,
} from '../profile/types'
import { estimateRoutineMinutes } from '../routine/duration'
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
  type RecommendationContext,
} from './context'
import {
  combineSportDemands,
  deriveUserSportProfiles,
  sportCatalog as defaultSportCatalog,
  sportForActivity,
  topRegions,
  type MovementAction,
  type SportCatalog,
  type SportProfile,
} from '../sports'
import {
  DEFAULT_RECOMMENDATION_POLICY,
  type RecommendationPolicy,
} from './policy'
import {
  composeMobility,
  composeStretch,
  isImpact,
  type Candidate,
  type SessionScript,
} from './compose'
import { doseOf, mobilitySessions, stretchedSeconds } from './dose'
import { GOAL_REGIONS } from './goal-regions'
import {
  dailyTurn,
  recentExposures,
  recentTemplateIds,
  repetitionPenalty,
} from './rotation'
import { THEMES, THEME_IDS, ZONES, rankThemes, type ThemeId } from './themes'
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

function weekdayOf(now: Date): Weekday {
  return WEEKDAY_BY_INDEX[now.getDay()] ?? 'mon'
}

function intersects<T>(set: Set<T>, values: T[]): boolean {
  return values.some((value) => set.has(value))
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
  /** Frescura (0–1): 1 si no se ha hecho en la ventana de rotación. */
  freshnessOf: (exercise: Exercise) => number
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

/** Gestos propios de un deporte: solo tienen sentido para quien lo practica. */
const SPORT_ACTIONS: MovementAction[] = ['kick', 'strike', 'swing', 'throw']

/** Saltos, frenadas y gestos deportivos: requieren un deporte que los pida. */
function isSportSpecific(exercise: Exercise): boolean {
  return (
    isImpact(exercise) ||
    exercise.movements.includes('jump') ||
    (exercise.actions ?? []).some((action) => SPORT_ACTIONS.includes(action))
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
    freshnessOf,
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
    weights.noveltyWithoutRandomness * freshnessOf(exercise),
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
    focusTheme,
    stretchMinutes = policy.stretchMinutes,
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

  // Con deporte hoy, posturas largas no: primero rendir y luego estirar.
  const sportToday = activity !== undefined && activity.kind !== 'rest'
  // De noche o para recuperar, cuerpo entero y sin trabajo activo.
  const calm = !sportToday && (isNight || primaryGoal === 'recovery')
  const script: SessionScript = sportToday ? 'dynamic' : calm ? 'calm' : 'range'

  if (primaryGoal === 'recovery' && !excluded.has('eccentric')) {
    excluded.set('eccentric', 'recommendation.excludedReason.recovery')
  }

  // Nivel del deporte principal. Sin nivel declarado, prudencia.
  const primaryUserSport =
    userSports.find((userSport) => userSport.priority === 'primary') ??
    userSports[0]
  const maxComplexity =
    policy.maxComplexityByLevel[primaryUserSport?.level ?? 'beginner']

  const practisedSports = new Set([
    ...userSports.map((userSport) => userSport.sportId),
    ...(activitySport ? [activitySport.id] : []),
  ])

  // Historial reciente: qué se ha hecho de verdad y cuándo.
  const exposures = recentExposures(
    recentSessions,
    catalog.exercises,
    now,
    policy.rotationWindowDays,
  )
  const impactIds = catalog.exercises.filter(isImpact).map((item) => item.id)
  const recentImpact = impactIds.some(
    (id) =>
      (exposures.get(id)?.daysSince ?? policy.rotationWindowDays) <
      policy.impactRestDays,
  )
  // Con precaución, de noche o para recuperar no hay saltos ni gestos rápidos.
  const gentle = cautious || calm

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
  // Ni postura larga ni final de rango sobre una zona que duele: solo mover.
  const strained = (exercise: Exercise) =>
    (exercise.mobility?.role === 'stretch' ||
      exercise.mobility?.role === 'active') &&
    intersects(painRegions, exercise.regions)
  if (painRegions.size > 0) {
    reasons.push({ key: 'recommendation.reason.painNoStretch' })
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
    if ((exercise.complexity ?? 1) > maxComplexity) {
      reasonsOut.push('recommendation.exclusion.level')
    }
    if (
      isSportSpecific(exercise) &&
      !intersects(practisedSports, exercise.sports)
    ) {
      reasonsOut.push('recommendation.exclusion.sport')
    }
    if (
      (gentle && isBallistic(exercise)) ||
      (recentImpact && isImpact(exercise))
    ) {
      reasonsOut.push('recommendation.exclusion.impact')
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
    freshnessOf: (exercise) =>
      Math.min(
        1,
        (exposures.get(exercise.id)?.daysSince ?? policy.rotationWindowDays) /
          policy.rotationWindowDays,
      ),
    disliked,
    focusRegions,
    globalStiffness,
  }

  // 6. Scoring + elegibilidad: qué conviene hoy, sin mirar todavía la rotación.
  const evaluated = catalog.exercises.map((exercise, index) => {
    const exclusionReasons = exclusionReasonsFor(exercise)
    const evaluation =
      exclusionReasons.length === 0
        ? scoreExercise(exercise, scoreContext)
        : { score: 0, contributions: [] }
    return { exercise, index, exclusionReasons, ...evaluation }
  })
  const suitable = evaluated.filter(
    (entry) => entry.exclusionReasons.length === 0 && entry.score > 0,
  )

  const byScore = (a: Candidate, b: Candidate) =>
    b.score - a.score || a.exercise.id.localeCompare(b.exercise.id)
  const suitableIds = new Set(suitable.map(({ exercise }) => exercise.id))
  const trace: CandidateTrace[] = evaluated.map((entry) => {
    const { exercise, exclusionReasons } = entry
    const contributions = [...entry.contributions]
    if (suitableIds.has(exercise.id)) {
      contributions.push({
        signal: 'novelty',
        delta:
          policy.dailyTurnWeight *
          dailyTurn(entry.index, now, policy.rotationWindowDays),
        reasonKey: 'recommendation.trace.novelty',
        evidenceLevel: 'expert-consensus',
      })
      const penalty = repetitionPenalty(exposures.get(exercise.id), policy)
      if (penalty > 0) {
        contributions.push({
          signal: 'rotation',
          delta: -penalty,
          reasonKey: 'recommendation.trace.rotation',
          evidenceLevel: 'expert-consensus',
        })
      }
    }
    return {
      exerciseId: exercise.id,
      eligible: exclusionReasons.length === 0,
      exclusionReasons,
      contributions,
      finalScore: contributions.reduce((total, item) => total + item.delta, 0),
    }
  })
  const candidates: Candidate[] = evaluated
    .map(({ exercise }, index) => ({
      exercise,
      score: trace[index]?.finalScore ?? 0,
    }))
    .filter(
      ({ exercise }) => suitableIds.has(exercise.id) && !strained(exercise),
    )
    .sort(byScore)
  if (exposures.size > 0) {
    reasons.push({ key: 'recommendation.reason.variety' })
  }
  if (sportToday) reasons.push({ key: 'recommendation.reason.sportToday' })

  // 6b. Zona protagonista: objetivo, deporte, rigidez y minutos que faltan.
  const week = stretchedSeconds(recentSessions, catalog.exercises, now, 0, 6)
  const mobility = (from: number, to: number) =>
    mobilitySessions(recentSessions, catalog.exercises, now, from, to)
  const ranked = rankThemes({
    primaryGoal,
    goals: profile.goals,
    sportDemand: sportToday ? demandOf(activitySport) : combined.regions,
    stiffness: scoreContext.regionalStiffness,
    sensitive: new Set(profile.sensitiveRegions),
    painful: painRegions,
    avoided: avoidRegions,
    covered: focusRegions,
    week,
    lastDay: mobility(0, 1),
    dayBefore: mobility(2, 2),
    turnOf: (index) => dailyTurn(index, now, ZONES.length),
    dynamicOnly: sportToday,
    policy,
  })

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

  // El reproductor usa el descanso del perfil: la dosis lo lleva puesto para
  // que la duración prometida sea la que se va a vivir.
  const restSeconds = profile.setRestSeconds ?? DEFAULT_SET_REST_SECONDS
  const doseWithin =
    (seconds: number, share: number) =>
    (exercise: Exercise): Prescription =>
      scaleToBudget(
        {
          ...scalePrescription(exercise.defaultPrescription, volumeMultiplier),
          restSeconds,
        },
        Math.max(policy.minExerciseSeconds, Math.round(seconds * share)),
      )
  const generated = (
    id: string,
    titleKey: string,
    items: RoutineItem[],
  ): GeneratedRoutine => ({
    id,
    titleKey,
    items,
    estimatedMinutes: estimateRoutineMinutes(items),
    origin: 'generated',
  })
  const level = primaryUserSport?.level
  // El PNF pide técnica y algo de esfuerzo: no con molestias ni de noche.
  const contractRelax =
    script === 'range' &&
    !cautious &&
    painRegions.size === 0 &&
    (level === 'intermediate' || level === 'advanced')
  const buildSession = (id: string, themeId: ThemeId): GeneratedRoutine => {
    const targetSeconds = Math.max(60, Math.round(targetMinutes * 60))
    const next = ranked.find(
      (other) => other !== themeId && !THEMES[other].minor,
    )
    const second =
      targetMinutes >= policy.secondThemeMinutes || sportToday
        ? (next ?? themeId)
        : themeId
    return {
      ...generated(
        id,
        `recommendation.theme.${themeId}`,
        composeMobility({
          candidates,
          script,
          main: themeId,
          second,
          targetSeconds,
          doseFor: doseWithin(targetSeconds, policy.maxExerciseShare),
          canGrow: !cautious,
          contractRelax,
          week,
          policy,
        }),
      ),
      themeId,
    }
  }
  const mainTheme: ThemeId =
    focusTheme ?? (calm ? 'full-body' : (ranked[0] ?? 'full-body'))

  // Los bloques genéricos no tienen región ni impacto declarados: con dolor o
  // precaución no se puede comprobar que encajen, así que no se proponen.
  const needsCheckedItems = cautious || painRegions.size > 0
  // Las rutinas de la biblioteca mandan solo justo antes de su deporte.
  const matchedTemplate =
    policy.preferTemplates && imminent && !focusTheme
      ? matchRoutineTemplate({
          templates: needsCheckedItems
            ? catalog.routines.filter((routine) =>
                routine.items.every((item) => item.kind === 'exercise'),
              )
            : catalog.routines,
          eligibleExerciseIds: suitableIds,
          primaryGoal,
          targetRegions,
          targetMinutes,
          moment: context.moment,
          level: primaryUserSport?.level ?? 'intermediate',
          policy,
          hasActivity: Boolean(activitySport),
          preferredTemplateIds: new Set(activitySport?.defaultPlanIds ?? []),
          recentTemplateIds: recentTemplateIds(
            recentSessions,
            now,
            policy.templateRestDays,
          ),
        })
      : undefined
  const templateItems = matchedTemplate?.items.map((item): RoutineItem => {
    if (!item.prescription) return item
    const prescription = {
      ...scalePrescription(
        item.prescription,
        cautious ? policy.amberVolumeMultiplier : 1,
      ),
      restSeconds,
    }
    return { ...item, prescription }
  })
  const primary: GeneratedRoutine =
    matchedTemplate && templateItems
      ? {
          id: `template-${matchedTemplate.id}`,
          titleKey: 'recommendation.routine.curated',
          title: matchedTemplate.name,
          items: templateItems,
          estimatedMinutes: estimateRoutineMinutes(templateItems),
          origin: 'template',
          templateId: matchedTemplate.id,
        }
      : buildSession('generated-primary', mainTheme)

  const primaryIds = new Set(
    primary.items
      .filter((item) => item.kind === 'exercise')
      .map((item) => item.exerciseId),
  )
  // Las alternativas son las siguientes zonas, no más de lo mismo.
  const alternatives = [...ranked, ...(calm ? [] : (['full-body'] as const))]
    .filter((id) => id !== primary.themeId)
    .slice(0, policy.maxAlternatives)
    .map((id, index) => buildSession(`generated-alt-${index + 1}`, id))
    .filter(({ items }) => items.length >= policy.minExercises)

  const stretchSeconds = Math.max(60, stretchMinutes * 60)
  const stretchItems = composeStretch({
    candidates,
    exclude: primaryIds,
    priorities: stretchPriorities(),
    targetSeconds: stretchSeconds,
    doseFor: doseWithin(stretchSeconds, 1),
    canGrow: !cautious,
    week,
    policy,
  })
  const stretch =
    stretchItems.length >= policy.minExercises
      ? generated('generated-stretch', 'recommendation.stretch', stretchItems)
      : undefined

  // La dosis de cada zona se cuenta por un lado, como en los estudios.
  const zone = primary.themeId
  const dose =
    zone && zone !== 'full-body' && !sportToday
      ? {
          minutes: Math.floor(doseOf(THEMES[zone].targets, week) / 60),
          goalMinutes: THEMES[zone].weeklyMinutes,
        }
      : undefined

  reasons.push({
    key: 'recommendation.reason.duration',
    params: { minutes: primary.estimatedMinutes },
  })

  // 8/10. Composición y explicación.
  return {
    status: cautious ? 'modify' : 'ready',
    primary: primary.items.length > 0 ? primary : undefined,
    alternatives,
    ...(stretch && { stretch }),
    ...(sportToday && { stretchAfterSport: true }),
    ...(dose && { dose }),
    reasons,
    excludedMethods: toExcludedMethods(excluded),
    ...(policy.includeTrace ? { trace } : {}),
  }

  /** De más a menos urgente: deporte de hoy, rigidez y lo que va corto. */
  function stretchPriorities() {
    const demand = demandOf(activitySport)
    const need = new Map<MobilityTarget, number>()
    for (const id of THEME_IDS) {
      const theme = THEMES[id]
      const region = (values: Partial<Record<BodyRegion, number>>) =>
        id === 'full-body' ? 0 : maxRegionValue(theme.regions, values)
      const base =
        theme.weight +
        region(scoreContext.regionalStiffness) +
        0.6 * region(demand)
      for (const target of theme.targets) {
        const missing = 1 - Math.min(1, (week.get(target) ?? 0) / 180)
        const value = base + 0.8 * missing
        need.set(target, Math.max(need.get(target) ?? 0, value))
      }
    }
    return [...need].sort((a, b) => b[1] - a[1]).map(([target]) => target)
  }
}

/** Lo que pide el deporte de hoy a cada región (0–1). */
function demandOf(
  sport: SportProfile | undefined,
): Partial<Record<BodyRegion, number>> {
  return sport?.regionDemands ?? {}
}

function toExcludedMethods(excluded: Map<Method, string>): ExcludedMethod[] {
  return [...excluded.entries()].map(([method, reasonKey]) => ({
    method,
    reasonKey,
  }))
}
