import type { Prescription } from '../exercise/types'
import type { EvidenceReference } from '../shared/evidence'
import type { LocalizedList, LocalizedText } from '../shared/localized'
import type { BodyRegion, Equipment, Goal, Timing } from '../shared/taxonomy'
import type { SessionPhase } from '../sports/types'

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
  /** Fase explícita; si falta, se deriva de las fases del ejercicio. */
  phase?: SessionPhase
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
  /** Clip orientativo que hace Floki; falta en rutinas guardadas antes. */
  demo?: string
  prescription?: Prescription
  /** Fase explícita; si falta, se usa un fallback por tipo de rutina. */
  phase?: SessionPhase
}

export type RoutineItem = RoutineExerciseItem | RoutineLabelItem

export type RoutineLevel = 'beginner' | 'intermediate' | 'advanced'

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
  /** Objetivo principal de la rutina (opcional en la migración v2). */
  goal?: Goal
  /** Nivel recomendado; si falta, se infiere del tipo de rutina. */
  level?: RoutineLevel
  /** Oculta la rutina de las listas sin romper ids antiguos. */
  deprecated?: boolean
  /** Id de la rutina que la sustituye. */
  replacedBy?: string
}
