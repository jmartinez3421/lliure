import type { RecommendationReason } from '@/domain/recommendation/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import type { ActivityKind } from '@/domain/session/types'
import type { Goal, Sport } from '@/domain/shared/taxonomy'
import type { UserSportProfile } from '@/domain/sports'
import {
  getSport,
  sportCatalog,
  type SeasonPhase,
  type SportLevel,
  type SportPriority,
} from '@/domain/sports'
import { DEFAULT_SET_REST_SECONDS } from '@/domain/profile/types'
import { activeActivities, emptyWeekSchedule } from '@/domain/profile/schedule'
import type {
  AppSettings,
  UserProfile,
  Weekday,
  WeeklyPlan,
  WeeklyPlanDay,
} from '@/domain/profile/types'

/** Pasos del editor completo del perfil (Ajustes). */
export const EDITOR_STEPS = [
  'sports',
  'schedule',
  'goals',
  'equipment',
  'sensitive',
  'preferences',
  'assessment',
  'plan',
] as const

export type EditorStep = (typeof EDITOR_STEPS)[number]

/** Pasos del onboarding inicial. */
export const QUICK_STEPS = ['goal', 'minutes', 'sports'] as const

export type QuickStep = (typeof QUICK_STEPS)[number]

/** Objetivos que se ofrecen al empezar; el resto se elige en el editor. */
export const QUICK_GOALS: Goal[] = [
  'general-mobility',
  'hip-rotation',
  'thoracic-extension',
  'shoulder-flexion',
  'ankle-dorsiflexion',
  'recovery',
]

export const QUICK_MINUTES = [5, 10, 15] as const

/** Detalle editable de un deporte seleccionado. */
export type SportDetail = {
  priority: SportPriority
  level: SportLevel
  seasonPhase?: SeasonPhase
  dominantSide?: 'left' | 'right' | 'none'
  nextSessionAt?: string
}

export type OnboardingDraft = {
  purposeAccepted: boolean
  sports: Sport[]
  weeklySessions: Partial<Record<Sport, number>>
  sportDetails: Partial<Record<Sport, SportDetail>>
  weeklySchedule: Record<Weekday, ActivityKind[]>
  goals: UserProfile['goals']
  equipment: UserProfile['equipment']
  sensitiveRegions: UserProfile['sensitiveRegions']
  preferredSessionMinutes: number
  setRestSeconds: number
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
    weeklySessions: {},
    sportDetails: {},
    weeklySchedule: emptyWeekSchedule(),
    goals: [],
    equipment: [],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    setRestSeconds: DEFAULT_SET_REST_SECONDS,
    reminderEnabled: false,
    reminderTime: '20:00',
    assessmentChoice: 'skip',
    locale,
  }
}

/** Borrador del onboarding: con aceptar el aviso ya se puede entrenar. */
export function createQuickDraft(locale: SupportedLocale): OnboardingDraft {
  return {
    ...createDraft(locale),
    goals: ['general-mobility'],
    preferredSessionMinutes: 10,
  }
}

export function isQuickStepValid(
  draft: OnboardingDraft,
  step: QuickStep,
): boolean {
  return step !== 'goal' || (draft.purposeAccepted && draft.goals.length > 0)
}

export function draftFromProfile(profile: UserProfile): OnboardingDraft {
  const details: Partial<Record<Sport, SportDetail>> = {}
  for (const sport of profile.sports) {
    const fromProfile = profile.sportProfiles?.find(
      (candidate) => candidate.sportId === sport,
    )
    details[sport] = {
      priority: fromProfile?.priority ?? 'secondary',
      level: fromProfile?.level ?? 'intermediate',
      seasonPhase: fromProfile?.seasonPhase,
      dominantSide: fromProfile?.dominantSide,
      nextSessionAt: fromProfile?.nextSessionAt,
    }
  }
  return {
    ...createDraft(profile.locale),
    purposeAccepted: true,
    sports: [...profile.sports],
    weeklySessions: { ...profile.weeklySessions },
    sportDetails: details,
    weeklySchedule: scheduleFromProfile(profile),
    goals: [...profile.goals],
    equipment: [...profile.equipment],
    sensitiveRegions: [...profile.sensitiveRegions],
    preferredSessionMinutes: profile.preferredSessionMinutes,
    setRestSeconds: profile.setRestSeconds ?? DEFAULT_SET_REST_SECONDS,
  }
}

export function isStepValid(draft: OnboardingDraft, step: EditorStep): boolean {
  switch (step) {
    case 'sports':
      return draft.sports.every(
        (sport) => (draft.weeklySessions[sport] ?? 0) >= 1,
      )
    case 'goals':
      return draft.goals.length > 0
    case 'preferences':
      return (
        draft.preferredSessionMinutes >= MIN_SESSION_MINUTES &&
        draft.preferredSessionMinutes <= MAX_SESSION_MINUTES
      )
    case 'schedule':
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
    const isFirst = draft.sports.length === 0
    return {
      ...draft,
      sports: draft.sports.includes(sport)
        ? draft.sports
        : [...draft.sports, sport],
      weeklySessions: {
        ...draft.weeklySessions,
        [sport]:
          (draft.weeklySessions[sport] ?? 0) > 0
            ? draft.weeklySessions[sport]
            : DEFAULT_WEEKLY_SESSIONS,
      },
      sportDetails: {
        ...draft.sportDetails,
        [sport]: draft.sportDetails[sport] ?? {
          priority: isFirst ? 'primary' : 'secondary',
          level: 'intermediate',
        },
      },
    }
  }
  const nextDetails = { ...draft.sportDetails }
  delete nextDetails[sport]
  const nextSchedule = { ...draft.weeklySchedule }
  for (const day of WEEKDAYS) {
    nextSchedule[day] = (nextSchedule[day] ?? []).filter(
      (activity) => activity !== sport,
    )
  }
  return {
    ...draft,
    sports: draft.sports.filter((item) => item !== sport),
    weeklySessions: { ...draft.weeklySessions, [sport]: 0 },
    sportDetails: nextDetails,
    weeklySchedule: nextSchedule,
  }
}

/** Actualiza el detalle editable de un deporte (nivel, prioridad, etc.). */
export function setSportDetail(
  draft: OnboardingDraft,
  sport: Sport,
  patch: Partial<SportDetail>,
): OnboardingDraft {
  const current = draft.sportDetails[sport] ?? {
    priority: 'secondary' as const,
    level: 'intermediate' as const,
  }
  return {
    ...draft,
    sportDetails: { ...draft.sportDetails, [sport]: { ...current, ...patch } },
  }
}

/**
 * Construye la selección multideporte a partir del borrador. El primer deporte
 * elegido es el principal; el resto, secundarios.
 */
export function buildUserSportProfiles(
  draft: OnboardingDraft,
): UserSportProfile[] {
  return draft.sports.map((sportId, index) => {
    const detail = draft.sportDetails[sportId]
    return {
      sportId,
      priority: detail?.priority ?? (index === 0 ? 'primary' : 'secondary'),
      level: detail?.level ?? 'intermediate',
      weeklyFrequency: draft.weeklySessions[sportId] ?? DEFAULT_WEEKLY_SESSIONS,
      sessionMinutes: draft.preferredSessionMinutes,
      days: WEEKDAYS.filter((day) =>
        (draft.weeklySchedule[day] ?? []).includes(sportId),
      ),
      sessionTypes: getSport(sportCatalog, sportId)?.sessionTypes ?? [
        'general',
      ],
      seasonPhase: detail?.seasonPhase,
      dominantSide: detail?.dominantSide,
      nextSessionAt: detail?.nextSessionAt,
    }
  })
}

/** Horario semanal por defecto a partir del perfil (o su horario guardado). */
function scheduleFromProfile(
  profile: UserProfile,
): Record<Weekday, ActivityKind[]> {
  const schedule = emptyWeekSchedule()
  if (profile.weeklySchedule) {
    for (const day of WEEKDAYS) {
      schedule[day] = [...(profile.weeklySchedule[day] ?? [])]
    }
    return schedule
  }
  for (const day of profile.trainingDays) {
    const count = profile.doubleDays.includes(day)
      ? Math.min(2, profile.sports.length)
      : 1
    schedule[day] = profile.sports.slice(0, Math.max(1, count))
  }
  return schedule
}

export function buildProfile(
  draft: OnboardingDraft,
  id: string,
  completedAt: string,
): UserProfile {
  const schedule = draft.weeklySchedule
  return {
    id,
    sports: draft.sports,
    sportProfiles: buildUserSportProfiles(draft),
    weeklySessions: draft.weeklySessions,
    trainingDays: WEEKDAYS.filter(
      (day) => activeActivities(schedule[day] ?? []).length > 0,
    ),
    doubleDays: WEEKDAYS.filter(
      (day) => activeActivities(schedule[day] ?? []).length > 1,
    ),
    weeklySchedule: schedule,
    goals: draft.goals,
    equipment: draft.equipment.length > 0 ? draft.equipment : ['none'],
    sensitiveRegions: draft.sensitiveRegions,
    preferredSessionMinutes: draft.preferredSessionMinutes,
    setRestSeconds: draft.setRestSeconds,
    locale: draft.locale,
    onboardingCompletedAt: completedAt,
  }
}

/** Aplica una edición conservando la identidad y la fecha de alta del perfil. */
export function mergeProfileEdit(
  existing: UserProfile,
  draft: OnboardingDraft,
): UserProfile {
  return {
    ...existing,
    ...buildProfile(draft, existing.id, ''),
    onboardingCompletedAt: existing.onboardingCompletedAt,
  }
}

export function buildSettings(draft: OnboardingDraft): AppSettings {
  return {
    theme: 'system',
    locale: draft.locale,
    haptics: true,
    sound: true,
    voice: false,
    analyticsConsent: false,
  }
}

export function buildInitialPlan(
  profile: UserProfile,
  weekStart: string,
): WeeklyPlan {
  const days: WeeklyPlanDay[] = WEEKDAYS.map((day) => {
    const scheduled = profile.weeklySchedule?.[day]
    const activities = scheduled
      ? activeActivities(scheduled)
      : activeActivities(
          profile.trainingDays.includes(day) ? profile.sports : [],
        )
    // Las rutinas del día las calcula el planificador a partir del horario y
    // del historial; el plan semanal solo guarda qué entreno toca cada día.
    return { day, activities, routineIds: [] }
  })

  return { id: `plan-${weekStart}`, weekStart, days }
}

export function planReasons(draft: OnboardingDraft): RecommendationReason[] {
  const trainingDays = WEEKDAYS.filter(
    (day) => activeActivities(draft.weeklySchedule[day] ?? []).length > 0,
  ).length
  const reasons: RecommendationReason[] = [
    { key: 'onboarding.plan.reasons.sports' },
    {
      key: 'onboarding.plan.reasons.days',
      params: { count: trainingDays },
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
