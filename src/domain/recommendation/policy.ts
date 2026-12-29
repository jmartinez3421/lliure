import type { SeasonPhase, SportLevel } from '../sports/types'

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
  /** Nº máximo de regiones objetivo derivadas de un deporte. */
  topRegionsLimit: number
  /** Umbral de demanda para considerar una región objetivo. */
  topRegionsThreshold: number
  /** Tope de minutos cuando hay una actividad de alta intensidad inminente. */
  imminentTargetMinutes: number
  /** Tope de minutos en día doble. */
  doubleDayTargetMinutes: number
  /** Tope de minutos en sesión de noche. */
  nightTargetMinutes: number
  /** Segundos mínimos por ejercicio en la rutina generada. */
  minExerciseSeconds: number
  /** Margen máximo por encima del objetivo antes de cortar (fracción). */
  routineOverflowFactor: number
  /** Fracción del objetivo que debe cubrirse para cerrar la rutina. */
  routineFillFactor: number
  /** Peso de la rigidez regional en el scoring. */
  stiffnessScoreWeight: number
  /** Peso de las agujetas regionales en el scoring. */
  sorenessScoreWeight: number
  /** Agujetas (0–1) a partir de las cuales penaliza cargar la zona. */
  sorenessHeavyThreshold: number
  /** Penalización por cargar una zona con agujetas altas. */
  sorenessHeavyPenalty: number
  /** Ventana (días) para analizar tolerancia histórica. */
  toleranceWindowDays: number
  /** Muestras mínimas para marcar un ejercicio como poco tolerado. */
  toleranceMinSamples: number
  /** Proporción de saltos a partir de la cual un ejercicio se evita. */
  toleranceSkipThreshold: number
  /** Penalización en el scoring a un ejercicio poco tolerado. */
  dislikedExercisePenalty: number
  /** Penalización a ejercicios que tocan el foco de un plan a largo plazo. */
  complementPenalty: number
  /** Rigidez general (0–10) a partir de la cual se prioriza la movilidad. */
  stiffnessMobilityThreshold: number
  /** Peso del impulso a la movilidad cuando hay rigidez general. */
  stiffnessMobilityWeight: number
  /** Factor de volumen por nivel del deporte principal. */
  levelVolumeFactors: Record<SportLevel, number>
  /** Factor de volumen por fase de temporada del deporte principal. */
  seasonVolumeFactors: Record<SeasonPhase, number>
  /** Complejidad máxima (1–5) que se propone según el nivel declarado. */
  maxComplexityByLevel: Record<SportLevel, number>
  /** Días (contando hoy) sin repetir impacto tras una sesión que lo incluía. */
  impactRestDays: number
  /** Ventana (días) en la que un accesorio espera su turno. */
  rotationWindowDays: number
  /** Penalización a lo hecho hace nada; se desvanece con los días. */
  rotationPenalty: number
  /** Días en que puede repetirse un ejercicio dentro de la ventana. */
  maxExerciseDays: number
  /** Peso del turno diario. */
  dailyTurnWeight: number
  /** Series máximas por ejercicio al completar el tiempo. */
  maxSets: number
  /** Lo más que se alarga una postura para completar el tiempo. */
  maxHoldSeconds: number
  /** Duración de una postura en contracción-relajación. */
  contractRelaxSeconds: number
  /** Impulso a las posturas que admiten contracción-relajación. */
  contractRelaxBonus: number
  /** Minutos a partir de los que la sesión cierra respirando. */
  breatheMinutes: number
  /** Parte de una sesión a partir de la que una zona es su protagonista. */
  themeLeadShare: number
  /** Lo que resta haber trabajado la zona ayer u hoy. */
  themeRestPenalty: number
  /** Minutos a partir de los que entra una segunda zona. */
  secondThemeMinutes: number
  /** Fracción del tiempo que se intenta cubrir cuando hay pocas opciones. */
  sparseFillFactor: number
  /** Parte del tiempo elegido que deben cubrir los estiramientos. */
  stretchFillFactor: number
  /** Duración de los estiramientos del día si no se elige otra. */
  stretchMinutes: number
  /** Preferencia por el plan más específico del deporte (el primero de la lista). */
  templateSpecificityWeight: number
  /** Días antes de volver a proponer la misma rutina de la biblioteca. */
  templateRestDays: number
  /** Si se adjunta la traza de scoring (explicabilidad). */
  includeTrace: boolean
  /** Si se prefieren rutinas curadas cuando encajan con el contexto. */
  preferTemplates: boolean
  /** Puntuación mínima para aceptar una rutina curada. */
  templateMatchMinScore: number
  /** Tolerancia de duración de una plantilla respecto al objetivo (fracción). */
  templateTimeTolerance: number
}

/**
 * Política de recomendación versionada. Centraliza los umbrales del motor para
 * que ninguna capa los duplique (junto con `DEFAULT_SAFETY_POLICY`).
 */
export const DEFAULT_RECOMMENDATION_POLICY: RecommendationPolicy = {
  version: '5.0.0',
  imminentActivityMinutes: 180,
  recentLoadHours: 48,
  amberVolumeMultiplier: 0.6,
  nightHourStart: 21,
  nightHourEnd: 6,
  minRoutineMinutes: 4,
  maxAlternatives: 2,
  maxExerciseShare: 0.25,
  minExercises: 3,
  maxExercises: 14,
  trendDays: 7,
  trendMinSamples: 3,
  trendPainThreshold: 3,
  trendFatigueThreshold: 6,
  lowEnergyLevel: 2,
  lowRecoveryLevel: 2,
  topRegionsLimit: 4,
  topRegionsThreshold: 0.4,
  imminentTargetMinutes: 10,
  doubleDayTargetMinutes: 8,
  nightTargetMinutes: 20,
  minExerciseSeconds: 90,
  routineOverflowFactor: 1.15,
  routineFillFactor: 0.9,
  stiffnessScoreWeight: 0.4,
  sorenessScoreWeight: 0.6,
  sorenessHeavyThreshold: 0.8,
  sorenessHeavyPenalty: 0.4,
  toleranceWindowDays: 30,
  toleranceMinSamples: 2,
  toleranceSkipThreshold: 0.5,
  dislikedExercisePenalty: 0.5,
  complementPenalty: 0.15,
  stiffnessMobilityThreshold: 4,
  stiffnessMobilityWeight: 0.12,
  levelVolumeFactors: { beginner: 0.85, intermediate: 1, advanced: 1.15 },
  seasonVolumeFactors: {
    off: 1,
    'pre-season': 1.1,
    'in-season': 0.9,
    recovery: 0.7,
  },
  maxComplexityByLevel: { beginner: 2, intermediate: 3, advanced: 5 },
  impactRestDays: 2,
  rotationWindowDays: 5,
  rotationPenalty: 0.5,
  maxExerciseDays: 3,
  dailyTurnWeight: 0.12,
  maxSets: 3,
  maxHoldSeconds: 60,
  contractRelaxSeconds: 45,
  contractRelaxBonus: 0.3,
  breatheMinutes: 8,
  themeLeadShare: 0.5,
  themeRestPenalty: 1.6,
  secondThemeMinutes: 14,
  sparseFillFactor: 0.8,
  stretchFillFactor: 0.97,
  stretchMinutes: 8,
  templateSpecificityWeight: 12,
  templateRestDays: 6,
  includeTrace: true,
  preferTemplates: true,
  templateMatchMinScore: 5,
  templateTimeTolerance: 0.35,
}
