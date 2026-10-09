import type { SafetyPolicy, ReadinessStatus } from './types'

export type ReadinessInput = {
  pain: number
  fatigue: number
  hasRedFlag: boolean
}

/**
 * Semáforo de autoregulación. Cualquier bandera roja fuerza `red`, sin
 * excepción, tal como exige la guía de seguridad.
 */
export function computeReadiness(
  input: ReadinessInput,
  policy: SafetyPolicy,
): ReadinessStatus {
  if (input.hasRedFlag) return 'red'
  if (input.pain >= policy.pain.amberMax + 1) return 'red'
  if (input.pain > policy.pain.greenMax) return 'amber'
  if (input.fatigue > policy.fatigue.amberMax) return 'red'
  if (input.fatigue > policy.fatigue.greenMax) return 'amber'
  return 'green'
}
