import type { ActivityKind } from '../session/types'
import type { UserProfile, Weekday } from './types'

/** Actividades que cuentan como entrenamiento (no descanso). */
export function activeActivities(activities: ActivityKind[]): ActivityKind[] {
  return activities.filter((kind) => kind !== 'rest' && kind !== 'other')
}

/**
 * ¿El perfil tiene agenda de entrenos? Sin ella no se puede distinguir un día
 * libre de un día sin datos, así que no se habla de «descanso».
 */
export function hasTrainingSchedule(
  profile: Pick<UserProfile, 'trainingDays' | 'weeklySchedule'>,
): boolean {
  return (
    profile.trainingDays.length > 0 ||
    Object.values(profile.weeklySchedule ?? {}).some((activities) =>
      activities.some((activity) => activity !== 'rest'),
    )
  )
}

export function emptyWeekSchedule(): Record<Weekday, ActivityKind[]> {
  return { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] }
}
