import { describe, expect, it } from 'vitest'
import type { RoutineItem } from '@/domain/routine/types'
import {
  buildCompletedItems,
  buildSessionLog,
  completedItemSeconds,
} from '@/domain/session/log'
import {
  buildSteps,
  type PlayerPlan,
  type StepRecord,
} from '@/domain/session/player'
import type {
  CompletedSessionItem,
  CompletionStatus,
  SubstitutionRecord,
} from '@/domain/session/types'

const prescription = {
  mode: 'duration' as const,
  sets: 2,
  value: 10,
  unit: 'seconds' as const,
  perSide: false,
  restSeconds: 0,
}

function planOf(items: RoutineItem[]): PlayerPlan {
  return { sessionId: 's1', items }
}

const oneItem: RoutineItem[] = [
  { kind: 'exercise', exerciseId: 'a', prescription },
]

const plan = planOf(oneItem)
const steps = buildSteps(oneItem)

function completed(stepIndex: number, elapsedMs = 10_000): StepRecord {
  return { stepIndex, outcome: 'completed', elapsedMs }
}

describe('buildCompletedItems', () => {
  it('marks an item completed when every set and side is done', () => {
    const items = buildCompletedItems(plan, steps, [completed(0), completed(1)])
    expect(items).toHaveLength(1)
    expect(items[0]?.status).toBe('completed')
    expect(items[0]?.completedSets).toBe(2)
    expect(items[0]?.skipped).toBe(false)
    expect(items[0]?.completedSeconds).toBe(20)
  })

  it('marks an item partial when only some sets are done', () => {
    const items = buildCompletedItems(plan, steps, [
      completed(0),
      { stepIndex: 1, outcome: 'skipped', elapsedMs: 3_000 },
    ])
    expect(items[0]?.status).toBe('partial')
    expect(items[0]?.completedSets).toBe(1)
    expect(items[0]?.skipped).toBe(false)
    expect(items[0]?.completedSeconds).toBe(13)
  })

  it('never counts a skipped item as adherence (no records)', () => {
    const items = buildCompletedItems(plan, steps, [])
    expect(items[0]?.status).toBe('skipped')
    expect(items[0]?.completedSets).toBe(0)
    expect(items[0]?.skipped).toBe(true)
    expect(items[0]?.completedSeconds).toBe(0)
  })

  it('flags substituted items and keeps the original exercise id', () => {
    const substitutions: SubstitutionRecord[] = [
      { itemIndex: 0, fromExerciseId: 'a', toExerciseId: 'a-easy' },
    ]
    const items = buildCompletedItems(
      plan,
      steps,
      [completed(0), completed(1)],
      { substitutions },
    )
    expect(items[0]?.status).toBe('substituted')
    expect(items[0]?.originalExerciseId).toBe('a')
  })

  it('attaches a skip reason to the item', () => {
    const items = buildCompletedItems(plan, steps, [], {
      skippedReasons: [{ itemIndex: 0, reason: 'pain' }],
    })
    expect(items[0]?.skippedReason).toBe('pain')
  })

  it('splits per-side items into left/right and tracks completed sides', () => {
    const perSide: RoutineItem[] = [
      {
        kind: 'exercise',
        exerciseId: 'a',
        prescription: { ...prescription, sets: 1, perSide: true },
      },
    ]
    const sideSteps = buildSteps(perSide)
    expect(sideSteps.map((step) => step.side)).toEqual(['left', 'right'])
    const items = buildCompletedItems(planOf(perSide), sideSteps, [
      completed(0),
      { stepIndex: 1, outcome: 'skipped', elapsedMs: 0 },
    ])
    expect(items[0]?.status).toBe('partial')
    expect(items[0]?.completedSets).toBe(0)
    expect(items[0]?.completedSides).toEqual(['left'])
  })

  it('property: every exercise item gets exactly one status', () => {
    const multi: RoutineItem[] = [
      { kind: 'exercise', exerciseId: 'a', prescription },
      { kind: 'label', label: { es: 'Respira' } },
      {
        kind: 'exercise',
        exerciseId: 'b',
        prescription: { ...prescription, sets: 1 },
      },
    ]
    const multiSteps = buildSteps(multi)
    const records: StepRecord[] = multiSteps.flatMap((step, index) =>
      index % 2 === 0
        ? [
            {
              stepIndex: index,
              outcome: 'completed' as const,
              elapsedMs: step.durationMs,
            },
          ]
        : [],
    )
    const items = buildCompletedItems(planOf(multi), multiSteps, records)
    const counts: Record<CompletionStatus, number> = {
      completed: 0,
      partial: 0,
      skipped: 0,
      substituted: 0,
    }
    for (const item of items) counts[item.status ?? 'completed'] += 1
    const total =
      counts.completed + counts.partial + counts.skipped + counts.substituted
    // Solo los items de ejercicio se registran (2), no los labels.
    expect(items).toHaveLength(2)
    expect(total).toBe(items.length)
  })
})

describe('completedItemSeconds', () => {
  it('is zero for a skipped item', () => {
    const item: CompletedSessionItem = {
      exerciseId: 'a',
      prescription,
      completedSets: 0,
      skipped: true,
    }
    expect(completedItemSeconds(item)).toBe(0)
  })

  it('prefers recorded seconds when present', () => {
    const item: CompletedSessionItem = {
      exerciseId: 'a',
      prescription,
      completedSets: 1,
      skipped: false,
      completedSeconds: 7,
    }
    expect(completedItemSeconds(item)).toBe(7)
  })

  it('estimates from completed sets for legacy logs', () => {
    const item: CompletedSessionItem = {
      exerciseId: 'a',
      prescription,
      completedSets: 2,
      skipped: false,
    }
    // 2 series × 10 s = 20 s
    expect(completedItemSeconds(item)).toBe(20)
  })
})

describe('buildSessionLog', () => {
  it('builds an exact log from real execution', () => {
    const log = buildSessionLog({
      plan,
      steps,
      records: [completed(0)],
      startedAt: '2026-10-10T09:00:00.000Z',
      completedAt: '2026-10-10T09:05:00.000Z',
    })
    expect(log.completionConfidence).toBe('exact')
    expect(log.plannedItems).toHaveLength(1)
    expect(log.completedItems[0]?.status).toBe('partial')
  })

  it('excludes label items from planned and completed lists', () => {
    const withLabel: RoutineItem[] = [
      { kind: 'label', label: { es: 'Calienta' } },
      { kind: 'exercise', exerciseId: 'a', prescription },
    ]
    const log = buildSessionLog({
      plan: planOf(withLabel),
      steps: buildSteps(withLabel),
      records: [completed(0), completed(1)],
      startedAt: '2026-10-10T09:00:00.000Z',
    })
    expect(log.plannedItems).toHaveLength(1)
    expect(log.completedItems).toHaveLength(1)
  })
})
