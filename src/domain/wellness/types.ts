export type WellnessKind = 'breathing' | 'meditation' | 'timer'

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

/**
 * Snapshot de una práctica de Calma en curso. La posición es el tiempo
 * transcurrido, así que sirve para cualquier línea temporal.
 */
export type PersistedWellness = {
  sessionId: string
  kind: WellnessKind
  slug: string
  startedAt: string
  status: 'running' | 'paused'
  targetMs: number
  elapsedMs: number
  savedAtMs: number
}
