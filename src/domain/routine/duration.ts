import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { RoutineItem } from './types'

/** Segundos estimados de todos los items con prescripción. */
export function estimateRoutineSeconds(items: RoutineItem[]): number {
  return items.reduce((total, item) => {
    if (!item.prescription) return total
    return total + estimatePrescriptionSeconds(item.prescription)
  }, 0)
}

export function estimateRoutineMinutes(items: RoutineItem[]): number {
  return Math.max(1, Math.round(estimateRoutineSeconds(items) / 60))
}
