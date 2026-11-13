import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { RoutineItem } from './types'

/**
 * Segundos estimados de todos los items con prescripción.
 *
 * `defaultRestSeconds` cubre las prescripciones sin descanso propio (rutinas
 * propias: se usa el descanso del perfil).
 */
export function estimateRoutineSeconds(
  items: RoutineItem[],
  defaultRestSeconds = 0,
): number {
  return items.reduce((total, item) => {
    if (!item.prescription) return total
    return (
      total + estimatePrescriptionSeconds(item.prescription, defaultRestSeconds)
    )
  }, 0)
}

export function estimateRoutineMinutes(
  items: RoutineItem[],
  defaultRestSeconds = 0,
): number {
  return Math.max(
    1,
    Math.round(estimateRoutineSeconds(items, defaultRestSeconds) / 60),
  )
}
