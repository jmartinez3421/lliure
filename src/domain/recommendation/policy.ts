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
  /** Fracción máxima del tiempo objetivo que puede ocupar un solo ejercicio. */
  maxExerciseShare: number
  /** Número mínimo de ejercicios por rutina generada. */
  minExercises: number
  /** Número máximo de ejercicios por rutina generada. */
  maxExercises: number
  /** Ventana (días) de check-ins para detectar tendencias. */
  trendDays: number
  /** Muestras mínimas en la ventana para considerar una tendencia. */
  trendMinSamples: number
  /** Dolor medio (0–10) a partir del cual la tendencia es persistente. */
  trendPainThreshold: number
  /** Fatiga media (0–10) a partir de la cual la tendencia es persistente. */
  trendFatigueThreshold: number
  /** Energía percibida (1–5) igual o por debajo de la cual se modera la sesión. */
  lowEnergyLevel: number
  /** Recuperación percibida (1–5) igual o por debajo de la cual se modera. */
  lowRecoveryLevel: number
}

/**
 * Política de recomendación versionada. Centraliza los umbrales del motor para
 * que ninguna capa los duplique (junto con `DEFAULT_SAFETY_POLICY`).
 */
export const DEFAULT_RECOMMENDATION_POLICY: RecommendationPolicy = {
  version: '2.1.0',
  imminentActivityMinutes: 180,
  recentLoadHours: 48,
  amberVolumeMultiplier: 0.6,
  nightHourStart: 21,
  nightHourEnd: 6,
  minRoutineMinutes: 4,
  maxAlternatives: 2,
  maxExerciseShare: 0.4,
  minExercises: 3,
  maxExercises: 8,
  trendDays: 7,
  trendMinSamples: 3,
  trendPainThreshold: 3,
  trendFatigueThreshold: 6,
  lowEnergyLevel: 2,
  lowRecoveryLevel: 2,
}
