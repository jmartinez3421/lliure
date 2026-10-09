import type { ActivityKind } from '../session/types'

export type RecommendationPolicy = {
  version: string
  /** Minutos por debajo de los cuales una actividad se considera inminente. */
  imminentActivityMinutes: number
  /** Ventana para considerar carga reciente. */
  recentLoadHours: number
  /** Multiplicador de volumen en ámbar (reduce sets). */
  amberVolumeMultiplier: number
  nightHourStart: number
  nightHourEnd: number
  /** Duración mínima de una rutina generada. */
  minRoutineMinutes: number
  maxAlternatives: number
  combatKinds: ActivityKind[]
}

/**
 * Política de recomendación versionada. Centraliza los umbrales del motor para
 * que ninguna capa los duplique (junto con `DEFAULT_SAFETY_POLICY`).
 */
export const DEFAULT_RECOMMENDATION_POLICY: RecommendationPolicy = {
  version: '1.0.0',
  imminentActivityMinutes: 180,
  recentLoadHours: 48,
  amberVolumeMultiplier: 0.6,
  nightHourStart: 21,
  nightHourEnd: 6,
  minRoutineMinutes: 4,
  maxAlternatives: 2,
  combatKinds: ['kickboxing', 'mma'],
}
