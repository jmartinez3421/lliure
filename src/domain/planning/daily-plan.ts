import type { UserProfile, Weekday } from '../profile/types'
import { activeActivities } from '../profile/schedule'
import { generateRecommendation } from '../recommendation/engine'
import type {
  RecommendationCatalog,
  RecommendationReason,
  Recommendation,
} from '../recommendation/types'
import type { RoutineItem } from '../routine/types'
import type { ActivityKind, DailyCheckIn, SessionLog } from '../session/types'
import { getSport, sportCatalog } from '../sports'

export type PlannedRoutine = {
  id: string
  /** Clave i18n del título (el dominio no devuelve texto traducido). */
  titleKey: string
  items: RoutineItem[]
  estimatedMinutes: number
  /** Actividad a la que responde la rutina (o `undefined` en descanso). */
  activity?: ActivityKind
  /** Clave i18n del deporte de la actividad, si aplica. */
  activityNameKey?: string
}

export type DailyPlan = {
  day: Weekday
  activities: ActivityKind[]
  routines: PlannedRoutine[]
  reasons: RecommendationReason[]
}

/** Título genérico según el momento; nunca enumera deportes concretos. */
function routineTitleKey(activity: ActivityKind | undefined): string {
  return activity ? 'plan.routine.preSport' : 'plan.routine.recovery'
}

function toPlannedRoutine(
  result: Recommendation,
  activity: ActivityKind | undefined,
  suffix: string,
): PlannedRoutine | undefined {
  const primary = result.primary
  if (!primary) return undefined
  return {
    id: `plan-${suffix}-${primary.id}`,
    titleKey: routineTitleKey(activity),
    items: primary.items,
    estimatedMinutes: primary.estimatedMinutes,
    activity,
    activityNameKey:
      activity && activity !== 'rest'
        ? getSport(sportCatalog, activity)?.nameKey
        : undefined,
  }
}

export type DailyPlanInput = {
  profile: UserProfile
  day: Weekday
  activities: ActivityKind[]
  recentSessions?: SessionLog[]
  catalog: RecommendationCatalog
  now: Date
}

/**
 * Planificador diario determinista: analiza la actividad del día y la carga
 * reciente de las sesiones y compone la mejor rutina de movilidad/estiramientos
 * reutilizando el motor de recomendación (sin check-in: se asume semáforo verde).
 */
export function planDay(input: DailyPlanInput): DailyPlan {
  const { profile, day, activities, recentSessions = [], catalog, now } = input
  const active = activeActivities(activities)

  const recommend = (
    activity: ActivityKind | undefined,
    suffix: string,
  ): Recommendation => {
    const checkIn: DailyCheckIn = {
      id: `plan-${suffix}`,
      createdAt: now.toISOString(),
      stiffness: 0,
      fatigue: 0,
      pain: 0,
      painRegions: [],
      domsRegions: [],
      redFlags: [],
      nextActivity: activity
        ? { kind: activity, startsInMinutes: 240 }
        : undefined,
      availableMinutes: profile.preferredSessionMinutes,
    }
    // En descanso priorizamos recuperación/movilidad general.
    const planProfile: UserProfile =
      activity === undefined
        ? {
            ...profile,
            goals: ['recovery', 'general-mobility', ...profile.goals],
          }
        : profile
    return generateRecommendation(
      { checkIn, profile: planProfile, recentSessions, now },
      catalog,
    )
  }

  const reasons: RecommendationReason[] = []
  const routines: PlannedRoutine[] = []

  if (active.length === 0) {
    const result = recommend(undefined, 'recovery')
    const routine = toPlannedRoutine(result, undefined, 'recovery')
    if (routine) routines.push(routine)
    reasons.push(...result.reasons)
    return { day, activities, routines, reasons }
  }

  active.slice(0, 2).forEach((activity, index) => {
    const suffix = `${activity}-${index}`
    const result = recommend(activity, suffix)
    const routine = toPlannedRoutine(result, activity, suffix)
    if (routine) routines.push(routine)
    reasons.push(...result.reasons)
  })

  return { day, activities, routines, reasons }
}
