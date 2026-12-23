import type { WellnessPhase } from '@/domain/wellness/types'

/**
 * Tono de color por fase. Tres acciones diferenciadas: inhalar (menta),
 * mantener (lavanda) y exhalar (azul suave). Ambas retenciones comparten el
 * tono de "mantener". Devuelve una variable CSS para poder animar el cambio.
 */
const PHASE_TONE: Record<WellnessPhase, string> = {
  inhale: 'var(--breath-inhale)',
  'inhale-top': 'var(--breath-inhale)',
  'hold-in': 'var(--breath-hold)',
  exhale: 'var(--breath-exhale)',
  'hold-out': 'var(--breath-hold)',
}

export function phaseTone(phase: WellnessPhase | undefined): string {
  return phase ? PHASE_TONE[phase] : 'var(--breath-inhale)'
}
