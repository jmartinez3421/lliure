import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { RoutineExerciseItem } from '../routine/types'
import type { PlayerPlan, PlayerSide, PlayerStep, StepRecord } from './player'
import type {
  CompletedSessionItem,
  CompletionConfidence,
  CompletionStatus,
  SessionItem,
  SessionLog,
  SkippedReasonEntry,
  SubstitutionRecord,
} from './types'

export type BuildItemsOptions = {
  substitutions?: SubstitutionRecord[]
  skippedReasons?: SkippedReasonEntry[]
}

type IndexedStep = { step: PlayerStep; index: number }

function isWorkStep(step: PlayerStep): boolean {
  return !step.isRest
}

/**
 * Construye los items ejecutados de una sesión a partir del plan, los pasos y
 * los registros de ejecución. Es una función **pura y determinista**.
 *
 * - `completedSets`: series con todos sus lados completados.
 * - `status`: `substituted` | `completed` | `skipped` | `partial`.
 * - `completedSeconds`: tiempo real transcurrido (acotado por paso).
 *
 * Los pasos sin registro se consideran no ejecutados (saltados), de modo que un
 * salto nunca cuenta como adherencia perfecta.
 */
export function buildCompletedItems(
  plan: PlayerPlan,
  steps: PlayerStep[],
  records: StepRecord[],
  options: BuildItemsOptions = {},
): CompletedSessionItem[] {
  const recordByStep = new Map<number, StepRecord>()
  for (const record of records) recordByStep.set(record.stepIndex, record)

  const substitutionByItem = new Map<number, string>()
  for (const substitution of options.substitutions ?? []) {
    substitutionByItem.set(substitution.itemIndex, substitution.fromExerciseId)
  }
  const reasonByItem = new Map<number, SkippedReasonEntry['reason']>()
  for (const entry of options.skippedReasons ?? []) {
    reasonByItem.set(entry.itemIndex, entry.reason)
  }

  const items: CompletedSessionItem[] = []

  plan.items.forEach((item, itemIndex) => {
    if (item.kind !== 'exercise') return

    const itemSteps: IndexedStep[] = steps
      .map((step, index) => ({ step, index }))
      .filter(({ step }) => step.itemIndex === itemIndex && isWorkStep(step))

    const completedStepIndexes = new Set<number>()
    const completedSides = new Set<PlayerSide>()
    let plannedSeconds = 0
    let completedSeconds = 0

    for (const { step, index } of itemSteps) {
      plannedSeconds += step.durationMs
      const record = recordByStep.get(index)
      if (!record) continue
      completedSeconds += Math.max(
        0,
        Math.min(record.elapsedMs, step.durationMs),
      )
      if (record.outcome === 'completed') {
        completedStepIndexes.add(index)
        if (step.side) completedSides.add(step.side)
      }
    }

    const sets = Math.max(1, item.prescription.sets)
    const expectedSides = item.prescription.perSide ? 2 : 1
    let completedSets = 0
    for (let set = 0; set < sets; set += 1) {
      const setSteps = itemSteps.filter(({ step }) => step.setIndex === set)
      if (
        setSteps.length === expectedSides &&
        setSteps.every(({ index }) => completedStepIndexes.has(index))
      ) {
        completedSets += 1
      }
    }

    const totalSteps = itemSteps.length
    const doneSteps = itemSteps.filter(({ index }) =>
      completedStepIndexes.has(index),
    ).length
    const substituted = substitutionByItem.has(itemIndex)
    const status: CompletionStatus = substituted
      ? 'substituted'
      : totalSteps > 0 && doneSteps >= totalSteps
        ? 'completed'
        : doneSteps === 0
          ? 'skipped'
          : 'partial'

    items.push({
      exerciseId: item.exerciseId,
      prescription: item.prescription,
      completedSets,
      skipped: status === 'skipped',
      status,
      originalExerciseId: substitutionByItem.get(itemIndex),
      plannedSeconds: Math.round(plannedSeconds / 1000),
      completedSeconds: Math.round(completedSeconds / 1000),
      completedSides: completedSides.size > 0 ? [...completedSides] : undefined,
      skippedReason: reasonByItem.get(itemIndex),
    })
  })

  return items
}

export type BuildLogParams = {
  plan: PlayerPlan
  steps: PlayerStep[]
  records: StepRecord[]
  startedAt: string
  completedAt?: string
  substitutions?: SubstitutionRecord[]
  skippedReasons?: SkippedReasonEntry[]
  completionConfidence?: CompletionConfidence
}

/** Construye el `SessionLog` completo a partir de la ejecución real. */
export function buildSessionLog(params: BuildLogParams): SessionLog {
  const plannedItems: SessionItem[] = params.plan.items
    .filter((item): item is RoutineExerciseItem => item.kind === 'exercise')
    .map((item) => ({
      exerciseId: item.exerciseId,
      prescription: item.prescription,
    }))

  return {
    id: params.plan.sessionId,
    templateId: params.plan.templateId,
    startedAt: params.startedAt,
    completedAt: params.completedAt,
    plannedItems,
    completedItems: buildCompletedItems(
      params.plan,
      params.steps,
      params.records,
      {
        substitutions: params.substitutions,
        skippedReasons: params.skippedReasons,
      },
    ),
    completionConfidence: params.completionConfidence ?? 'exact',
  }
}

/**
 * Segundos realmente completados de un item. Usa `completedSeconds` cuando
 * existe (registro exacto) y, si no, estima a partir de las series completadas
 * (logs legacy). Un item saltado no aporta volumen.
 */
export function completedItemSeconds(item: CompletedSessionItem): number {
  if (item.skipped || item.completedSets <= 0) return 0
  if (typeof item.completedSeconds === 'number' && item.completedSeconds > 0) {
    return item.completedSeconds
  }
  const sets = Math.max(0, Math.min(item.completedSets, item.prescription.sets))
  if (sets === 0) return 0
  return estimatePrescriptionSeconds({ ...item.prescription, sets })
}
