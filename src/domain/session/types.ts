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

export type CompletedSessionItem = SessionItem & {
  completedSets: number
  skipped: boolean
}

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
}
