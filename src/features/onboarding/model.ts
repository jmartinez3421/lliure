import type { RecommendationReason } from '@/domain/recommendation/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import type { ActivityKind } from '@/domain/session/types'
import type { Sport } from '@/domain/shared/taxonomy'
import type {
  AppSettings,
  UserProfile,
  Weekday,
  WeeklyPlan,
  WeeklyPlanDay,
} from '@/domain/profile/types'

export const ONBOARDING_STEPS = [
  'welcome',
  'sports',
  'schedule',
  'goals',
  'equipment',
  'sensitive',
  'preferences',
  'assessment',
  'plan',
] as const

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

export type OnboardingDraft = {
  purposeAccepted: boolean
  sports: Sport[]
  weeklySessions: Record<Sport, number>
  trainingDays: Weekday[]
  doubleDays: Weekday[]
  goals: UserProfile['goals']
  equipment: UserProfile['equipment']
  sensitiveRegions: UserProfile['sensitiveRegions']
  preferredSessionMinutes: number
  reminderEnabled: boolean
  reminderTime: string
  assessmentChoice: 'skip' | 'later'
  locale: SupportedLocale
}

export const WEEKDAYS: Weekday[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
]

export const MIN_SESSION_MINUTES = 5
export const MAX_SESSION_MINUTES = 60
const DEFAULT_WEEKLY_SESSIONS = 3

export function createDraft(locale: SupportedLocale): OnboardingDraft {
  return {
    purposeAccepted: false,
    sports: [],
    weeklySessions: { crossfit: 0, kickboxing: 0, mma: 0, hiking: 0 },
    trainingDays: [],
    doubleDays: [],
    goals: [],
    equipment: [],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    reminderEnabled: false,
    reminderTime: '20:00',
    assessmentChoice: 'skip',
    locale,
  }
}

export function draftFromProfile(profile: UserProfile): OnboardingDraft {
  return {
    ...createDraft(profile.locale),
    purposeAccepted: true,
    sports: [...profile.sports],
    weeklySessions: { ...profile.weeklySessions },
    trainingDays: [...profile.trainingDays],
    doubleDays: [...profile.doubleDays],
    goals: [...profile.goals],
    equipment: [...profile.equipment],
    sensitiveRegions: [...profile.sensitiveRegions],
    preferredSessionMinutes: profile.preferredSessionMinutes,
  }
}

export function isStepValid(
  draft: OnboardingDraft,
  step: OnboardingStep,
): boolean {
  switch (step) {
    case 'welcome':
      return draft.purposeAccepted
    case 'sports':
      return (
        draft.sports.length > 0 &&
        draft.sports.every((sport) => draft.weeklySessions[sport] >= 1)
      )
    case 'schedule':
      return draft.trainingDays.length > 0
    case 'goals':
      return draft.goals.length > 0
    case 'preferences':
      return (
        draft.preferredSessionMinutes >= MIN_SESSION_MINUTES &&
        draft.preferredSessionMinutes <= MAX_SESSION_MINUTES
      )
    case 'equipment':
    case 'sensitive':
    case 'assessment':
    case 'plan':
      return true
  }
}

export function setSportEnabled(
  draft: OnboardingDraft,
  sport: Sport,
  enabled: boolean,
): OnboardingDraft {
  if (enabled) {
    return {
      ...draft,
      sports: draft.sports.includes(sport)
        ? draft.sports
        : [...draft.sports, sport],
      weeklySessions: {
        ...draft.weeklySessions,
        [sport]:
          draft.weeklySessions[sport] > 0
            ? draft.weeklySessions[sport]
            : DEFAULT_WEEKLY_SESSIONS,
      },
    }
  }
  return {
    ...draft,
    sports: draft.sports.filter((item) => item !== sport),
    weeklySessions: { ...draft.weeklySessions, [sport]: 0 },
  }
}

export function buildProfile(
  draft: OnboardingDraft,
  id: string,
  completedAt: string,
): UserProfile {
  return {
    id,
    sports: draft.sports,
    weeklySessions: draft.weeklySessions,
    trainingDays: draft.trainingDays,
    doubleDays: draft.doubleDays,
    goals: draft.goals,
    equipment: draft.equipment.length > 0 ? draft.equipment : ['none'],
    sensitiveRegions: draft.sensitiveRegions,
    preferredSessionMinutes: draft.preferredSessionMinutes,
    locale: draft.locale,
    onboardingCompletedAt: completedAt,
  }
}

export function buildSettings(draft: OnboardingDraft): AppSettings {
  return {
    theme: 'dark',
    locale: draft.locale,
    haptics: true,
    sound: true,
    voice: false,
  }
}

export function buildInitialPlan(
  profile: UserProfile,
  weekStart: string,
): WeeklyPlan {
  const days: WeeklyPlanDay[] = WEEKDAYS.map((day) => {
    const isTraining = profile.trainingDays.includes(day)
    const isDouble = profile.doubleDays.includes(day)
    const activities: ActivityKind[] = isTraining ? [...profile.sports] : []
    const routineIds: string[] = []

    if (isTraining) {
      if (profile.sports.includes('crossfit')) routineIds.push('pre-crossfit-8')
      if (
        profile.sports.includes('kickboxing') ||
        profile.sports.includes('mma')
      ) {
        routineIds.push('pre-combat-10')
      }
      if (profile.sensitiveRegions.length > 0) {
        routineIds.push('recovery-soft-15')
      }
    } else {
      routineIds.push('morning-7')
    }

    if (isDouble) routineIds.push('night-10')

    return { day, activities, routineIds }
  })

  return { id: `plan-${weekStart}`, weekStart, days }
}

export function planReasons(draft: OnboardingDraft): RecommendationReason[] {
  const reasons: RecommendationReason[] = [
    { key: 'onboarding.plan.reasons.sports' },
    {
      key: 'onboarding.plan.reasons.days',
      params: { count: draft.trainingDays.length },
    },
    {
      key: 'onboarding.plan.reasons.minutes',
      params: { minutes: draft.preferredSessionMinutes },
    },
  ]
  if (draft.sensitiveRegions.length > 0) {
    reasons.push({ key: 'onboarding.plan.reasons.sensitive' })
  }
  return reasons
}

/** Lunes (ISO date) de la semana de `now`. */
export function weekStartOf(now: Date): string {
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  const sinceMonday = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - sinceMonday)
  return date.toISOString().slice(0, 10)
}

export { newId } from '@/lib/id'
