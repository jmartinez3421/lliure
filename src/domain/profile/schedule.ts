import type { ActivityKind } from '../session/types'
import type { Weekday } from './types'

/** Actividades que cuentan como entrenamiento (no descanso). */
export function activeActivities(activities: ActivityKind[]): ActivityKind[] {
  return activities.filter((kind) => kind !== 'rest' && kind !== 'other')
}

export function emptyWeekSchedule(): Record<Weekday, ActivityKind[]> {
  return { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] }
}
