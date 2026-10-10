import type { PlayerStep } from '../session/player'

/** Fases de una respiración guiada, en orden de ciclo. */
export type BreathPhase = 'inhale' | 'hold-in' | 'exhale' | 'hold-out'

/**
 * Patrón respiratorio en segundos. La exhalación suele ser igual o más larga
 * que la inhalación en los patrones de relajación.
 */
export type BreathPattern = {
  inhaleSeconds: number
  holdInSeconds: number
  exhaleSeconds: number
  holdOutSeconds: number
}

/** Tipos de respiración disponibles: tres fijos y uno personalizable. */
export type BreathingModeId = 'box' | '478' | 'relax' | 'custom'

/** Preset fijo: solo metadatos + patrón; los textos viven en i18n. */
export type FixedBreathingPreset = {
  id: Exclude<BreathingModeId, 'custom'>
  pattern: BreathPattern
  defaultCycles: number
  nameKey: string
  descriptionKey: string
  usesKey: string
}

/** Preset guardado por el usuario (nombre libre, texto local). */
export type CustomBreathingPreset = {
  id: string
  name: string
  pattern: BreathPattern
  cycles: number
  createdAt: string
  updatedAt: string
}

/** Plan de una sesión de respiración; serializable para pasar por la ruta. */
export type BreathingPlan = {
  sessionId: string
  mode: BreathingModeId
  /** `true` si procede de la configuración personalizada. */
  custom: boolean
  presetId?: string
  /** Clave i18n del preset fijo. */
  presetNameKey?: string
  /** Nombre del preset personalizado, congelado al empezar. */
  presetName?: string
  pattern: BreathPattern
  cycles: number
}

/** Paso del reproductor, compatible con `PlayerStep` y con fase explícita. */
export type BreathingStep = PlayerStep & {
  phase: BreathPhase
  cycle: number
}

/** Snapshot serializable para restaurar una respiración tras cierre/background. */
export type PersistedBreathing = {
  plan: BreathingPlan
  status: 'running' | 'paused'
  stepIndex: number
  remainingMs: number
  savedAtMs: number
}

/**
 * Registro de una sesión (completa o parcial). Almacena minutos y ciclos para
 * el historial y la gráfica; nunca texto clínico.
 */
export type BreathingSessionLog = {
  id: string
  mode: BreathingModeId
  custom: boolean
  presetId?: string
  presetNameKey?: string
  presetName?: string
  startedAt: string
  completedAt?: string
  minutes: number
  cyclesCompleted: number
  cyclesPlanned: number
  completed: boolean
}
