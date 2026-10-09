import { describe, expect, it } from 'vitest'
import {
  PROGRESSION_ORDER,
  progressionChecklist,
  sessionCompliance,
  suggestProgression,
} from '@/domain/progress/progression'
import type { Prescription } from '@/domain/exercise/types'
import type { SessionLog } from '@/domain/session/types'

const prescription: Prescription = {
  mode: 'reps',
  sets: 3,
  value: 10,
  unit: 'reps',
  perSide: true,
  restSeconds: 15,
}

function log(overrides: Partial<SessionLog> = {}): SessionLog {
  return {
    id: 's1',
    startedAt: '2026-10-09T09:00:00.000Z',
    completedAt: '2026-10-09T09:10:00.000Z',
    plannedItems: [{ exerciseId: 'e1', prescription }],
    completedItems: [
      { exerciseId: 'e1', prescription, completedSets: 3, skipped: false },
    ],
    ...overrides,
  }
}

describe('session compliance', () => {
  it('is 1 when every planned set is completed', () => {
    expect(sessionCompliance(log())).toBe(1)
  })

  it('drops when sets are missing or skipped', () => {
    const partial = log({
      completedItems: [
        { exerciseId: 'e1', prescription, completedSets: 1, skipped: false },
      ],
    })
    expect(sessionCompliance(partial)).toBeCloseTo(1 / 3, 5)

    const skipped = log({
      completedItems: [
        { exerciseId: 'e1', prescription, completedSets: 3, skipped: true },
      ],
    })
    expect(sessionCompliance(skipped)).toBe(0)
  })

  it('is 0 with no planned items', () => {
    expect(
      sessionCompliance(log({ plannedItems: [], completedItems: [] })),
    ).toBe(0)
  })
})

describe('progression suggestion', () => {
  it('consolidates technique when compliance is low', () => {
    const result = suggestProgression({ prescription, compliance: 0.5 })
    expect(result.variable).toBe('technique')
    expect(result.reasonKey).toBe('progress.progression.reason.complianceLow')
    expect(result.next).toEqual(prescription)
  })

  it('steps back when the next-day response worsens', () => {
    const result = suggestProgression({
      prescription,
      compliance: 1,
      painDelta: 2,
    })
    expect(result.variable).toBe('technique')
    expect(result.reasonKey).toBe('progress.progression.reason.respondedPoorly')
    expect(result.next.sets).toBe(2)
  })

  it('regresses after an abandoned session', () => {
    const result = suggestProgression({
      prescription,
      compliance: 0.2,
      abandoned: true,
    })
    expect(result.reasonKey).toBe('progress.progression.reason.abandoned')
    expect(result.next.sets).toBe(2)
  })

  it('holds and works time under tension at high RPE', () => {
    const result = suggestProgression({ prescription, compliance: 1, rpe: 9 })
    expect(result.variable).toBe('time-under-tension')
    expect(result.next.tempo).toBeDefined()
  })

  it('progresses a single variable when ready', () => {
    const result = suggestProgression({ prescription, compliance: 1, rpe: 5 })
    expect(result.variable).toBe('volume')
    expect(result.next.value).toBe(prescription.value + 2)
    // Solo cambia una dimensión (las series se mantienen).
    expect(result.next.sets).toBe(prescription.sets)
  })

  it('keeps a stable variable order', () => {
    expect(PROGRESSION_ORDER[0]).toBe('technique')
    expect(PROGRESSION_ORDER.at(-1)).toBe('specificity')
  })
})

describe('progression checklist', () => {
  it('marks completed and rated sessions', () => {
    const checklist = progressionChecklist(
      log({ postPain: 1, postStiffness: 1, followUp24h: undefined }),
    )
    const byKey = Object.fromEntries(
      checklist.map((item) => [item.key, item.done]),
    )
    expect(byKey['progress.progression.checklist.completed']).toBe(true)
    expect(byKey['progress.progression.checklist.ratings']).toBe(true)
    expect(byKey['progress.progression.checklist.response']).toBe(false)
  })
})
