import { contentManifest } from '@/content/content-manifest'
import { baselineCheckIn } from '@/domain/session/checkin'
import type {
  ActivityKind,
  DailyCheckIn,
  SessionLog,
} from '@/domain/session/types'
import { generateRecommendation } from '@/domain/recommendation/engine'
import type { UserProfile, Weekday } from '@/domain/profile/types'
import type { Exercise } from '@/domain/exercise/types'
import type { SportId } from '@/domain/shared/taxonomy'
import type { SportLevel, UserSportProfile } from '@/domain/sports/types'
import { estimateRoutineSeconds } from '@/domain/routine/duration'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}
const byId = new Map(catalog.exercises.map((item) => [item.id, item]))
const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function sport(
  sportId: SportId,
  level: SportLevel = 'intermediate',
): UserSportProfile {
  return {
    sportId,
    level,
    priority: 'primary',
    weeklyFrequency: 3,
    sessionMinutes: 20,
    days: [],
    sessionTypes: ['general'],
  }
}

export type MonthOptions = {
  minutes: number
  sports?: UserSportProfile[]
  goals: UserProfile['goals']
  equipment: UserProfile['equipment']
  hour?: number
  checkIn?: Partial<DailyCheckIn>
  schedule?: Partial<Record<Weekday, ActivityKind>>
  /** Si el usuario completa la sesión propuesta cada día. */
  trains?: boolean
}

export type SimulatedDay = {
  exercises: Exercise[]
  minutes: number
}

/** 28 días seguidos siguiendo la propuesta, con el historial realimentado. */
export function simulateMonth(options: MonthOptions): SimulatedDay[] {
  const sessions: SessionLog[] = []
  const checkIns: DailyCheckIn[] = []
  const days: SimulatedDay[] = []
  for (let day = 0; day < 28; day += 1) {
    const now = new Date(2026, 9, 5 + day, options.hour ?? 17)
    const activity = options.schedule?.[WEEKDAYS[now.getDay()] ?? 'mon']
    const checkIn: DailyCheckIn = {
      ...baselineCheckIn({
        id: `c${day}`,
        createdAt: now.toISOString(),
        availableMinutes: options.minutes,
        activity,
      }),
      ...options.checkIn,
    }
    if (options.checkIn) checkIns.push(checkIn)
    const profile: UserProfile = {
      id: 'u1',
      sports: (options.sports ?? []).map((item) => item.sportId),
      sportProfiles: options.sports ?? [],
      weeklySessions: {},
      trainingDays: [],
      doubleDays: [],
      // Hoy prioriza la recuperación en los días libres de quien tiene agenda.
      goals:
        options.schedule && !activity
          ? ['recovery', 'general-mobility', ...options.goals]
          : options.goals,
      equipment: options.equipment,
      sensitiveRegions: [],
      preferredSessionMinutes: options.minutes,
      locale: 'es',
    }
    const { primary } = generateRecommendation(
      {
        checkIn,
        profile,
        recentSessions: sessions,
        recentCheckIns: checkIns,
        now,
      },
      catalog,
    )
    const items = (primary?.items ?? []).flatMap((item) =>
      item.kind === 'exercise' ? [item] : [],
    )
    days.push({
      exercises: items.flatMap((item) => byId.get(item.exerciseId) ?? []),
      minutes: estimateRoutineSeconds(primary?.items ?? []) / 60,
    })
    if (options.trains === false) continue
    sessions.push({
      id: `s${day}`,
      templateId: primary?.templateId,
      startedAt: now.toISOString(),
      completedAt: now.toISOString(),
      plannedItems: items,
      completedItems: items.map((item) => ({
        exerciseId: item.exerciseId,
        prescription: item.prescription,
        completedSets: item.prescription.sets,
        skipped: false,
      })),
    })
  }
  return days
}
