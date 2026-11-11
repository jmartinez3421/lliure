import { describe, expect, it } from 'vitest'
import type { ActivityKind } from '@/domain/session/types'
import { selectTodaySession } from '@/domain/planning/today-session'

describe('today session selector', () => {
  const base = {
    hasActiveSession: false,
    activities: ['rest'] as ActivityKind[],
    hasRecommendation: true,
  }

  it('prioritises resuming an active session', () => {
    expect(
      selectTodaySession({
        ...base,
        hasActiveSession: true,
        programRoutineId: 'pre-run',
        activities: ['running'],
      }),
    ).toEqual({ kind: 'resume' })
  })

  it('prioritises the active program when not paused', () => {
    expect(
      selectTodaySession({
        ...base,
        programRoutineId: 'pre-run',
        activities: ['running'],
      }),
    ).toEqual({ kind: 'program', routineId: 'pre-run' })
  })

  it('ignores a paused program', () => {
    expect(
      selectTodaySession({
        ...base,
        programRoutineId: 'pre-run',
        programPaused: true,
      }),
    ).toEqual({ kind: 'recommended' })
  })

  it('falls back to rest when there is no recommendation', () => {
    expect(selectTodaySession({ ...base, hasRecommendation: false })).toEqual({
      kind: 'rest',
    })
  })
})
