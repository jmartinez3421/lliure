import type {
  BreathPhase as BasicPhase,
  BreathPattern,
} from '../breathing/types'

export type WellnessKind = 'breathing' | 'meditation' | 'timer'

/** Fases de la respiración; `inhale-top` es el segundo sorbo del suspiro. */
export type WellnessPhase = BasicPhase | 'inhale-top'

export type BreathStep = {
  readonly phase: WellnessPhase
  readonly seconds: number
}

/** Práctica de Calma, completa o parcial. Nunca guarda texto libre. */
export type WellnessSessionLog = {
  id: string
  kind: WellnessKind
  /** Protocolo practicado. */
  slug: string
  startedAt: string
  completedAt?: string
  /** Minutos realmente practicados. */
  minutes: number
  completed: boolean
}

/** Sonido y tacto elegidos para una práctica. */
export type WellnessOptions = {
  bells: boolean
  ambient: boolean
  haptics: boolean
  voice: boolean
}

/** Todo lo necesario para reconstruir una práctica. */
export type WellnessConfig = {
  sessionId: string
  kind: WellnessKind
  slug: string
  /** Duración elegida. */
  seconds: number
  /** Ritmo elegido de un protocolo de respiración. */
  pace?: string
  /** Patrón propio, con su nombre si es un preset guardado. */
  custom?: { pattern: BreathPattern; name?: string }
  /** Campana cada tantos minutos (temporizador). */
  intervalMinutes?: number
  options?: WellnessOptions
}

/** Práctica en curso, restaurable tras un cierre. */
export type PersistedWellness = {
  config: WellnessConfig
  startedAt: string
  elapsedMs: number
}
