import type { Weekday } from '../profile/types'
import type { ProgressionVariable } from '../progress/progression'
import type { LocalizedText } from '../shared/localized'
import type { Equipment, Goal, SportId } from '../shared/taxonomy'

/** Tipo de bloque: sesión principal, micro-sesión o mantenimiento. */
export type ProgramBlockKind = 'main' | 'micro' | 'maintenance'

/**
 * Bloque de un programa. Referencia **rutinas existentes** por id (no duplica
 * contenido) y define cuántas semanas y exposiciones semanales abarca.
 */
export type ProgramBlock = {
  id: string
  /** Clave i18n del foco del bloque. */
  focusKey: string
  weeks: number
  sessionsPerWeek: number
  kind: ProgramBlockKind
  routineIds: string[]
}

/** Elegibilidad: a qué deportes/equipo/objetivos encaja el programa. */
export type ProgramEligibility = {
  sports?: SportId[]
  equipment?: Equipment[]
  goals?: Goal[]
}

export type ProgramProgressionRule = {
  variable: ProgressionVariable
  reasonKey: string
  /** Cada cuántas sesiones completadas se aplica la sugerencia. */
  everySessions: number
}

/**
 * Programa de varias semanas. Contenido declarativo validado en build; no
 * prescribe rehabilitación ni sustituye la planificación principal del deporte.
 */
export type TrainingProgram = {
  id: string
  version: number
  title: LocalizedText
  summary: LocalizedText
  goal: Goal
  durationWeeks: number
  sessionsPerWeek: number
  eligibility: ProgramEligibility
  blocks: ProgramBlock[]
  progressionRules: ProgramProgressionRule[]
  /**
   * Rutinas de versiones anteriores del programa. Ya no se proponen, pero sus
   * sesiones siguen contando para quien se inscribió antes del cambio.
   */
  legacyRoutineIds?: string[]
  /** Semanas de carga: a partir de la siguiente, el programa es de descarga. */
  deloadAfterWeeks?: number
  /** Ids de evaluación (protocolos) para medir el resultado. */
  outcomeMeasures: string[]
}

/** Inscripción persistida del usuario en un programa (una activa). */
export type ProgramEnrollment = {
  id: string
  programId: string
  programVersion: number
  startedAt: string
  pausedAt?: string
  days: Weekday[]
}

export type ProgramProgress = {
  sessionsDone: number
  week: number
  totalWeeks: number
  blockIndex: number
  block?: ProgramBlock
  inDeload: boolean
  completed: boolean
}

export type ProgramNextStep = {
  routineId?: string
  kind: ProgramBlockKind
  reasonKey: string
}

export type ProgramProgressionSuggestion = {
  variable: ProgressionVariable
  reasonKey: string
}
