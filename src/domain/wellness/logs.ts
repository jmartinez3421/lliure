import type { BreathingSessionLog } from '../breathing/types'
import type { WellnessSessionLog } from './types'

/**
 * Toda la práctica de Calma en un solo formato. La respiración guiada redondea
 * a un minuto como mínimo, así que se descarta la que no llegó a un ciclo.
 */
export function calmLogs(
  breathing: BreathingSessionLog[],
  wellness: WellnessSessionLog[],
): WellnessSessionLog[] {
  const adapted = breathing
    .filter((log) => log.cyclesCompleted > 0)
    .map((log): WellnessSessionLog => ({
      id: log.id,
      kind: 'breathing',
      slug: log.mode,
      startedAt: log.startedAt,
      completedAt: log.completedAt,
      minutes: log.minutes,
      completed: log.completed,
    }))
  return [...adapted, ...wellness]
}
