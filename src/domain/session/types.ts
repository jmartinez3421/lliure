import type { Prescription } from '../exercise/types'
import type { BodyRegion, SportId } from '../shared/taxonomy'

/**
 * Actividad del día: cualquier deporte del catálogo más el descanso.
 * `SportId` ya incluye `general` y `other` para actividad general y
 * personalizada, de modo que ampliar el catálogo no cambia este tipo.
 */
export type ActivityKind = SportId | 'rest'

export type ActivityContext = {
  kind: ActivityKind
  startsInMinutes: number
}

export type DailyCheckIn = {
  id: string
  createdAt: string
  stiffness: number
  fatigue: number
  pain: number
  painRegions: BodyRegion[]
  domsRegions: BodyRegion[]
  redFlags: string[]
  nextActivity?: ActivityContext
  availableMinutes: number
  /** Energía percibida (1–5). Opcional (contexto enriquecido). */
  energy?: number
  /** Recuperación percibida (1–5). Opcional. */
  recovery?: number
  /** Rigidez por región (0–5). Opcional. */
  stiffnessByRegion?: Partial<Record<BodyRegion, number>>
  /** Agujetas/dolor muscular por región (0–5). Opcional. */
  sorenessByRegion?: Partial<Record<BodyRegion, number>>
}

export type SessionItem = {
  exerciseId: string
  prescription: Prescription
}

/** Estado real de ejecución de un item de sesión. */
export type CompletionStatus =
  'completed' | 'partial' | 'skipped' | 'substituted'

/** Motivo no clínico por el que se salta un ejercicio. */
export type SkippedReason = 'pain' | 'too-hard' | 'time' | 'equipment' | 'other'

/**
 * Item ejecutado de una sesión. Los campos de la Fase 1 son **opcionales** para
 * que los logs anteriores sigan siendo legibles sin falsificar precisión.
 */
export type CompletedSessionItem = SessionItem & {
  completedSets: number
  skipped: boolean
  /** Estado de ejecución (Fase 1). Ausente en logs legacy. */
  status?: CompletionStatus
  /** Ejercicio original si el item fue sustituido por una regresión. */
  originalExerciseId?: string
  plannedSeconds?: number
  completedSeconds?: number
  completedSides?: Array<'left' | 'right' | 'both'>
  skippedReason?: SkippedReason
  perceivedEffort?: number
  discomfort?: number
}

/** Sustitución de un ejercicio por otro dentro de una sesión. */
export type SubstitutionRecord = {
  itemIndex: number
  fromExerciseId: string
  toExerciseId: string
}

/** Motivo de salto asociado a un item. */
export type SkippedReasonEntry = {
  itemIndex: number
  reason: SkippedReason
}

/** Fidelidad del registro: `legacy-assumed` en logs anteriores a la Fase 1. */
export type CompletionConfidence = 'exact' | 'legacy-assumed'

export type SessionFollowUp = {
  recordedAt: string
  pain: number
  stiffness: number
}

export type SessionLog = {
  id: string
  templateId?: string
  startedAt: string
  completedAt?: string
  plannedItems: SessionItem[]
  completedItems: CompletedSessionItem[]
  preCheckInId?: string
  postStiffness?: number
  postPain?: number
  usefulness?: number
  notes?: string
  followUp24h?: SessionFollowUp
  /**
   * Fidelidad del registro de ejecución. `exact` cuando se registró set/lado/
   * tiempo real (Fase 1); `legacy-assumed` en logs migrados que asumían
   * completado. Ausente se interpreta como legacy en métricas de fidelidad.
   */
  completionConfidence?: CompletionConfidence
}
