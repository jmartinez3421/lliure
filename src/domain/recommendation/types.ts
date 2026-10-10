import type { Exercise } from '../exercise/types'
import type { RoutineItem, RoutineTemplate } from '../routine/types'
import type { Restriction, UserProfile } from '../profile/types'
import type { DailyCheckIn, SessionLog } from '../session/types'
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

/** Señal del motor que contribuye al scoring de un ejercicio. */
export type RecommendationSignal =
  | 'sportDemand'
  | 'nextSession'
  | 'userNeed'
  | 'goal'
  | 'phase'
  | 'preference'
  | 'novelty'
  | 'equipment'
  | 'stiffness'
  | 'soreness'
  | 'tolerance'

export type ScoreContribution = {
  signal: RecommendationSignal
  delta: number
  /** Clave i18n del motivo (el dominio nunca devuelve texto traducido). */
  reasonKey: string
  evidenceLevel: 'strong' | 'moderate' | 'limited' | 'expert-consensus'
}

/** Traza explicable de un candidato (no se muestran números al usuario). */
export type CandidateTrace = {
  exerciseId: string
  eligible: boolean
  exclusionReasons: string[]
  contributions: ScoreContribution[]
  finalScore: number
}

export type Recommendation = {
  status: RecommendationStatus
  primary?: GeneratedRoutine
  alternatives: GeneratedRoutine[]
  reasons: RecommendationReason[]
  excludedMethods: ExcludedMethod[]
  safetyMessageKey?: string
  /** Traza de scoring por candidato (explicabilidad). Opcional. */
  trace?: CandidateTrace[]
}

export type RecommendationCatalog = {
  exercises: Exercise[]
  routines: RoutineTemplate[]
}

export type RecommendationInput = {
  checkIn: DailyCheckIn
  profile: UserProfile
  recentSessions?: SessionLog[]
  recentCheckIns?: DailyCheckIn[]
  restrictions?: Restriction[]
  now: Date
}
