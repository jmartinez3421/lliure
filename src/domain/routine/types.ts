import type { Prescription } from '../exercise/types'
import type { EvidenceReference } from '../shared/evidence'
import type { LocalizedList, LocalizedText } from '../shared/localized'
import type { BodyRegion, Equipment, Timing } from '../shared/taxonomy'

export type RoutineKind =
  | 'morning'
  | 'night'
  | 'pre-workout'
  | 'pre-crossfit'
  | 'pre-combat'
  | 'post-workout'
  | 'focus'
  | 'recovery'
  | 'mobility'
  | 'universal'

export type RoutineExerciseItem = {
  kind: 'exercise'
  exerciseId: string
  prescription: Prescription
  note?: LocalizedText
}

/**
 * Bloque sin ejercicio de biblioteca (p. ej. "Raise 90 s", "shadowboxing").
 * Evita inflar la biblioteca con movimientos de calentamiento genéricos.
 */
export type RoutineLabelItem = {
  kind: 'label'
  label: LocalizedText
  /** Descripción breve para mostrar durante el entreno. */
  note?: LocalizedText
  prescription?: Prescription
}

export type RoutineItem = RoutineExerciseItem | RoutineLabelItem

export type RoutineTemplate = {
  id: string
  slug: string
  version: number
  name: LocalizedText
  summary: LocalizedText
  kind: RoutineKind
  regions: BodyRegion[]
  timing: Timing[]
  estimatedMinutes: number
  equipment: Equipment[]
  items: RoutineItem[]
  evidence: EvidenceReference[]
  safetyNotes: LocalizedList
}
