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

/** Tipos de respiración de la 1.x, presentes en su historial. */
export type BreathingModeId = 'box' | '478' | 'relax' | 'custom'

/** Preset guardado por el usuario (nombre libre, texto local). */
export type CustomBreathingPreset = {
  id: string
  name: string
  pattern: BreathPattern
  cycles: number
  createdAt: string
  updatedAt: string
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
