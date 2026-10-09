import type { Exercise } from '../exercise/types'
import type { RoutineItem, RoutineTemplate } from '../routine/types'
import type { Restriction, UserProfile } from '../profile/types'
import type { DailyCheckIn, SessionLog } from '../session/types'
import type { LocalizedText } from '../shared/localized'
import type { Method } from '../shared/taxonomy'

export type RecommendationStatus = 'ready' | 'modify' | 'stop'

/** Motivo explicable. `key` es una clave i18n, nunca texto traducido. */
export type RecommendationReason = {
  key: string
  params?: Record<string, string | number>
}

export type GeneratedRoutine = {
  id: string
  /** Clave i18n del título (el dominio no devuelve texto traducido). */
  titleKey: string
  items: RoutineItem[]
  estimatedMinutes: number
  origin: 'template' | 'generated'
  templateId?: string
}

export type ExcludedMethod = {
  method: Method
  reasonKey: string
}

export type Recommendation = {
  status: RecommendationStatus
  primary?: GeneratedRoutine
  alternatives: GeneratedRoutine[]
  reasons: RecommendationReason[]
  excludedMethods: ExcludedMethod[]
  safetyMessageKey?: string
}

export type RecommendationCatalog = {
  exercises: Exercise[]
  routines: RoutineTemplate[]
}

export type RecommendationInput = {
  checkIn: DailyCheckIn
  profile: UserProfile
  recentSessions?: SessionLog[]
  restrictions?: Restriction[]
  now: Date
}

/** Nombre localizado de un ejercicio, útil para previsualizaciones. */
export type ExerciseName = LocalizedText
