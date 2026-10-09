import type { Prescription } from '../exercise/types'
import type { RoutineItem } from '../routine/types'
import type { ActivityKind } from '../session/types'
import type { LocalizedText } from '../shared/localized'
import type { SupportedLocale } from '../shared/locales'
import type { BodyRegion, Equipment, Goal, Sport } from '../shared/taxonomy'

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type UserProfile = {
  id: string
  name?: string
  sports: Sport[]
  weeklySessions: Record<Sport, number>
  trainingDays: Weekday[]
  doubleDays: Weekday[]
  goals: Goal[]
  equipment: Equipment[]
  sensitiveRegions: BodyRegion[]
  preferredSessionMinutes: number
  locale: SupportedLocale
  onboardingCompletedAt?: string
}

export type WeeklyPlanDay = {
  day: Weekday
  activities: ActivityKind[]
  routineIds: string[]
}

export type WeeklyPlan = {
  id: string
  weekStart: string
  days: WeeklyPlanDay[]
}

export type ReminderKind = 'morning' | 'night' | 'assessment'

export type Reminder = {
  id: string
  label: LocalizedText
  time: string
  days: Weekday[]
  enabled: boolean
  kind: ReminderKind
}

export type Restriction = {
  id: string
  region: BodyRegion
  reason: string
  until?: string
}

export type FavoriteRefType = 'exercise' | 'routine'

export type Favorite = {
  id: string
  refType: FavoriteRefType
  refId: string
  createdAt: string
}

export type CustomRoutine = {
  id: string
  name: LocalizedText
  items: RoutineItem[]
  createdAt: string
  updatedAt: string
}

export type AppTheme = 'dark' | 'light' | 'system'

export type AppSettings = {
  theme: AppTheme
  locale: SupportedLocale
  haptics: boolean
  sound: boolean
  voice: boolean
}

export type ContentVersionInfo = {
  version: string
  updatedAt: string
}

/** Utilidad de tipado para planes de rutina propios reutilizables. */
export type CustomRoutineItem = {
  exerciseId: string
  prescription: Prescription
}
