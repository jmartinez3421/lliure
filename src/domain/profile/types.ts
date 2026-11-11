import type { Prescription } from '../exercise/types'
import type { RoutineItem, RoutineKind } from '../routine/types'
import type { ActivityKind } from '../session/types'
import type { UserSportProfile } from '../sports/types'
import type { LocalizedText } from '../shared/localized'
import type { SupportedLocale } from '../shared/locales'
import type { BodyRegion, Equipment, Goal, Sport } from '../shared/taxonomy'

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

/** Opciones de descanso entre series (segundos). */
export const SET_REST_OPTIONS = [5, 10, 15, 20] as const
export const DEFAULT_SET_REST_SECONDS = 5

export type UserProfile = {
  id: string
  name?: string
  /**
   * Deportes seleccionados. Se conserva por compatibilidad con la V1 y para
   * perfiles migrados; el motor prioriza `sportProfiles` cuando existe.
   */
  sports: Sport[]
  /** Frecuencia semanal por deporte (legado). Ahora parcial: solo los elegidos. */
  weeklySessions: Partial<Record<Sport, number>>
  /**
   * Selección multideporte con prioridad, nivel, frecuencia y contexto.
   * Fuente principal del recomendador a partir de la V2.
   */
  sportProfiles?: UserSportProfile[]
  trainingDays: Weekday[]
  doubleDays: Weekday[]
  /** Entrenos programados por día de la semana (vacío = descanso). */
  weeklySchedule?: Record<Weekday, ActivityKind[]>
  goals: Goal[]
  equipment: Equipment[]
  sensitiveRegions: BodyRegion[]
  preferredSessionMinutes: number
  /** Descanso entre series del reproductor (segundos). Por defecto 5. */
  setRestSeconds?: number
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

/** Cómo tratar una región restringida: evitar por completo o reducir carga. */
export type RestrictionStrategy = 'avoid' | 'reduce'

export type Restriction = {
  id: string
  region: BodyRegion
  /** Motivo no clínico indicado por el usuario. */
  reason: string
  /** Caducidad ISO; si falta, la restricción no caduca. */
  until?: string
  /** `avoid` (por defecto) excluye la región; `reduce` limita métodos intensos. */
  strategy?: RestrictionStrategy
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
  /** Contexto heredado al adaptar una plantilla (opcional). */
  kind?: RoutineKind
}

export type AppTheme = 'dark' | 'light' | 'system'

/** Objetivo semanal flexible elegido por el usuario. */
export type WeeklyGoalKind = 'sessions' | 'minutes'

export type WeeklyGoal = {
  kind: WeeklyGoalKind
  target: number
}

/** Franja horaria en la que no se notifica (24 h). */
export type QuietHours = {
  start: number
  end: number
}

export type AppSettings = {
  theme: AppTheme
  locale: SupportedLocale
  haptics: boolean
  sound: boolean
  voice: boolean
  /** Consentimiento de analítica local (por defecto desactivado). */
  analyticsConsent?: boolean
  /** Objetivo semanal (sesiones o minutos). */
  weeklyGoal?: WeeklyGoal
  /** Horas de silencio de recordatorios. */
  quietHours?: QuietHours
  /** Categorías de recordatorio desactivadas. */
  disabledReminderKinds?: ReminderKind[]
  /** Forzar reducción de movimiento (además de `prefers-reduced-motion`). */
  reducedMotion?: boolean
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
