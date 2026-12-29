import type { Exercise } from '../exercise/types'
import type { RoutineItem, RoutineTemplate } from '../routine/types'
import type { Restriction, UserProfile } from '../profile/types'
import type { DailyCheckIn, SessionLog } from '../session/types'
import type { BodyRegion, Method } from '../shared/taxonomy'
import type { LocalizedText } from '../shared/localized'
import type { ThemeId } from './themes'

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
  /** Título localizado cuando la rutina viene del contenido curado. */
  title?: LocalizedText
  items: RoutineItem[]
  estimatedMinutes: number
  origin: 'template' | 'generated'
  templateId?: string
  /** Zona protagonista de una sesión generada. */
  themeId?: ThemeId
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
  | 'complement'
  | 'rotation'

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
  /** Sesión aparte solo de estiramientos. */
  stretch?: GeneratedRoutine
  /** Hoy hay deporte: los estiramientos, mejor después. */
  stretchAfterSport?: boolean
  /** Lo estirado esta semana en la zona protagonista. */
  dose?: { minutes: number; goalMinutes: number }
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
  /**
   * Regiones que ya cubre el plan a largo plazo (p. ej. el foco de un programa
   * activo). La recomendación diaria las **modera** para complementar al resto
   * del cuerpo en lugar de repetir el mismo foco.
   */
  focusRegions?: BodyRegion[]
  /** Zona elegida a mano para hoy («Ajustar»): manda sobre el resto. */
  focusTheme?: ThemeId
  /** Duración elegida para los estiramientos. */
  stretchMinutes?: number
  now: Date
}
