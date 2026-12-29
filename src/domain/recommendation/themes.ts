import type { MobilityTarget } from '../exercise/mobility'
import type { BodyRegion, Goal } from '../shared/taxonomy'
import { doseOf, type TargetDose } from './dose'
import type { RecommendationPolicy } from './policy'

/** Zona protagonista de una sesión de movilidad. */
export const THEME_IDS = [
  'hips',
  'legs',
  'ankles',
  'shoulders',
  'spine',
  'neck',
  'full-body',
] as const
export type ThemeId = (typeof THEME_IDS)[number]

export type Theme = {
  /** Lo que se estira. */
  targets: readonly MobilityTarget[]
  /** Regiones del catálogo que la representan. */
  regions: readonly BodyRegion[]
  goals: readonly Goal[]
  /** Las zonas grandes van antes que las pequeñas a igualdad de lo demás. */
  weight: number
  /**
   * Meta semanal de minutos estirados, contando un lado: unos 3 min por zona
   * fina. Por encima de ~10 min por músculo no se ha visto mejora añadida (S20).
   */
  weeklyMinutes: number
  /** Zona pequeña: nunca acompaña a otra, solo sale por mérito propio. */
  minor?: true
}

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  hips: {
    targets: ['hip-flexors', 'glutes', 'adductors'],
    regions: ['hip-adductors'],
    goals: ['hip-rotation', 'adductor-length'],
    weight: 0.5,
    weeklyMinutes: 10,
  },
  legs: {
    targets: ['hamstrings', 'quads', 'calves'],
    regions: ['knee'],
    goals: ['knee-control'],
    weight: 0.25,
    weeklyMinutes: 10,
  },
  ankles: {
    targets: ['calves', 'feet'],
    regions: ['ankle-foot'],
    goals: ['ankle-dorsiflexion'],
    weight: 0,
    weeklyMinutes: 6,
    minor: true,
  },
  shoulders: {
    targets: ['chest', 'lats', 'shoulders'],
    regions: ['shoulder-scapula'],
    goals: [
      'shoulder-flexion',
      'shoulder-external-rotation',
      'scapular-control',
    ],
    weight: 0.25,
    weeklyMinutes: 10,
  },
  spine: {
    targets: ['upper-back', 'waist', 'lower-back'],
    regions: ['thoracic-spine'],
    goals: ['thoracic-extension', 'thoracic-rotation'],
    weight: 0.25,
    weeklyMinutes: 10,
  },
  neck: {
    targets: ['neck', 'wrists'],
    regions: ['neck', 'wrist-elbow'],
    goals: ['neck-control', 'wrist-extension'],
    weight: -0.7,
    weeklyMinutes: 6,
    minor: true,
  },
  'full-body': {
    targets: [
      'hip-flexors',
      'lats',
      'hamstrings',
      'chest',
      'glutes',
      'upper-back',
      'adductors',
      'waist',
      'quads',
      'lower-back',
      'shoulders',
      'calves',
    ],
    regions: ['full-body'],
    goals: ['recovery'],
    weight: 0,
    weeklyMinutes: 40,
  },
}

/** Las que pueden ser protagonistas por sí solas. */
export const ZONES = THEME_IDS.filter(
  (id): id is Exclude<ThemeId, 'full-body'> => id !== 'full-body',
)

export type ThemeRankInput = {
  primaryGoal: Goal
  goals: readonly Goal[]
  /** Demanda de los deportes del perfil por región (0–1). */
  sportDemand: Partial<Record<BodyRegion, number>>
  /** Rigidez por región (0–1). */
  stiffness: Partial<Record<BodyRegion, number>>
  sensitive: ReadonlySet<BodyRegion>
  painful: ReadonlySet<BodyRegion>
  avoided: ReadonlySet<BodyRegion>
  /** Lo que ya trabaja el programa activo. */
  covered: ReadonlySet<BodyRegion>
  /** Estirado en la semana. */
  week: TargetDose
  /** Sesiones de movilidad de ayer u hoy, y de anteayer. */
  lastDay: readonly TargetDose[]
  dayBefore: readonly TargetDose[]
  /** Turno del día (0–1) de cada posición, para desempatar sin azar. */
  turnOf: (index: number) => number
  /** Con deporte hoy no se estira largo: manda lo que ese deporte pide. */
  dynamicOnly: boolean
  policy: RecommendationPolicy
}

const strongest = (
  regions: readonly BodyRegion[],
  values: Partial<Record<BodyRegion, number>>,
) => Math.max(0, ...regions.map((region) => values[region] ?? 0))

/**
 * Zonas de más a menos conveniente hoy. Suben las del objetivo, las que pide el
 * deporte, las rígidas y las que van cortas de minutos esta semana; bajan las
 * que se acaban de estirar, las doloridas y las que ya lleva un programa.
 */
export function rankThemes(input: ThemeRankInput): ThemeId[] {
  const { policy } = input
  const touches = (set: ReadonlySet<BodyRegion>, theme: Theme) =>
    theme.regions.some((region) => set.has(region))
  return ZONES.filter((id) => !touches(input.avoided, THEMES[id]))
    .map((id, index) => {
      const theme = THEMES[id]
      const goal = theme.goals.includes(input.primaryGoal)
        ? 1.3
        : theme.goals.some((item) => input.goals.includes(item))
          ? 0.6
          : 0
      const minutes = doseOf(theme.targets, input.week) / 60
      const missing = Math.max(0, 1 - minutes / theme.weeklyMinutes)
      const led = (sessions: readonly TargetDose[]) =>
        sessions.some((dose) => {
          const all = [...dose.values()].reduce((sum, value) => sum + value, 0)
          return doseOf(theme.targets, dose) >= all * policy.themeLeadShare
        })
      const rest = led(input.lastDay)
        ? policy.themeRestPenalty
        : led(input.dayBefore)
          ? policy.themeRestPenalty / 3
          : 0
      const score =
        theme.weight +
        goal +
        (input.dynamicOnly ? 1 : 0.5) *
          strongest(theme.regions, input.sportDemand) +
        0.8 * strongest(theme.regions, input.stiffness) +
        (touches(input.sensitive, theme) ? 0.2 : 0) +
        (theme.minor ? 0.3 : 0.6) * missing +
        0.3 * input.turnOf(index) -
        rest -
        (missing === 0 ? 0.2 : 0) -
        // Con dolor, la última pida lo que pida lo demás; antes de un deporte,
        // moverla con suavidad sigue teniendo sentido.
        (touches(input.painful, theme) ? (input.dynamicOnly ? 1 : 10) : 0) -
        (touches(input.covered, theme) ? 0.5 : 0)
      return { id, score }
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .map(({ id }) => id)
}
