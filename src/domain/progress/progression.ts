import type { Prescription } from '../exercise/types'
import type { CompletedSessionItem, SessionLog } from '../session/types'

/**
 * Variables de progresión, en el orden en que deben tocarse. Se progresa **una
 * sola variable principal cada vez**; las demás se mantienen.
 */
export type ProgressionVariable =
  | 'technique'
  | 'active-range'
  | 'time-under-tension'
  | 'volume'
  | 'lever'
  | 'resistance'
  | 'speed'
  | 'specificity'

export const PROGRESSION_ORDER: ProgressionVariable[] = [
  'technique',
  'active-range',
  'time-under-tension',
  'volume',
  'lever',
  'resistance',
  'speed',
  'specificity',
]

export type ProgressionChecklistItem = {
  key: string
  done: boolean
}

export type ProgressionSuggestion = {
  /** Variable que toca mover ahora mismo. */
  variable: ProgressionVariable
  /** Clave i18n del motivo (el dominio no devuelve texto). */
  reasonKey: string
  /** Prescripción sugerida con una única variable ajustada. */
  next: Prescription
  /** Checklist de cumplimiento asociada. */
  checklist: ProgressionChecklistItem[]
}

export type ProgressionInput = {
  /** Prescripción ejecutada por última vez. */
  prescription: Prescription
  /** Cumplimiento de la sesión (0–1). */
  compliance: number
  /** RPE medio percibido (0–10), si se registró. */
  rpe?: number
  /** Cambio de dolor respecto a la sesión previa (positivo = peor). */
  painDelta?: number
  /** Cambio de rigidez respecto a la sesión previa (positivo = peor). */
  stiffnessDelta?: number
  /** La sesión no se completó (abandonada). */
  abandoned?: boolean
}

/** Fracción de series completadas respecto a las planificadas (0–1). */
export function sessionCompliance(log: SessionLog): number {
  const planned = log.plannedItems.reduce(
    (total, item) => total + item.prescription.sets,
    0,
  )
  if (planned === 0) return 0
  const completed = log.completedItems.reduce((total, item) => {
    if (item.skipped) return total
    return total + Math.min(item.completedSets, item.prescription.sets)
  }, 0)
  return Math.min(1, completed / planned)
}

function completedFor(
  log: SessionLog,
  exerciseId: string,
): CompletedSessionItem[] {
  return log.completedItems.filter((item) => item.exerciseId === exerciseId)
}

/** Checklist de cumplimiento y respuesta diferida. */
export function progressionChecklist(
  log: SessionLog,
): ProgressionChecklistItem[] {
  const allCompleted = log.completedItems.every((item) => !item.skipped)
  const hasPostRatings =
    log.postPain !== undefined || log.postStiffness !== undefined
  return [
    { key: 'progress.progression.checklist.completed', done: allCompleted },
    {
      key: 'progress.progression.checklist.no-skips',
      done: log.completedItems.every((item) => !item.skipped),
    },
    { key: 'progress.progression.checklist.ratings', done: hasPostRatings },
    {
      key: 'progress.progression.checklist.response',
      done: log.followUp24h !== undefined,
    },
  ]
}

/**
 * Sugiere qué variable mover a partir del cumplimiento y de la respuesta (24 h).
 * Es una heurística de producto determinista: no es una regla fisiológica ni un
 * umbral de carga.
 */
export function suggestProgression(
  input: ProgressionInput,
): ProgressionSuggestion {
  const { prescription, compliance } = input

  const adverse =
    (input.painDelta ?? 0) >= 2 || (input.stiffnessDelta ?? 0) >= 3

  if (input.abandoned || adverse) {
    // Retroceder: menos series, mismo estímulo. Prioriza técnica.
    return {
      variable: 'technique',
      reasonKey: input.abandoned
        ? 'progress.progression.reason.abandoned'
        : 'progress.progression.reason.respondedPoorly',
      next: { ...prescription, sets: Math.max(1, prescription.sets - 1) },
      checklist: [],
    }
  }

  if (compliance < 0.8) {
    return {
      variable: 'technique',
      reasonKey: 'progress.progression.reason.complianceLow',
      next: prescription,
      checklist: [],
    }
  }

  if ((input.rpe ?? 0) >= 8) {
    return {
      variable: 'time-under-tension',
      reasonKey: 'progress.progression.reason.highRpe',
      next: {
        ...prescription,
        tempo: prescription.tempo ?? '2-1-2',
      },
      checklist: [],
    }
  }

  // Progreso: una sola variable. Si es corta, sube repeticiones/segundos.
  const isDuration = prescription.unit === 'seconds'
  const step = isDuration ? 5 : 2
  return {
    variable: 'volume',
    reasonKey: 'progress.progression.reason.readyToProgress',
    next: { ...prescription, value: prescription.value + step },
    checklist: [],
  }
}

/** Adjunta el checklist a una sugerencia (atajo para la UI). */
export function withProgressionChecklist(
  suggestion: ProgressionSuggestion,
  log: SessionLog,
): ProgressionSuggestion {
  return { ...suggestion, checklist: progressionChecklist(log) }
}

export { completedFor }
