import { describe, expect, it } from 'vitest'
import type { RoutineItem } from '@/domain/routine/types'
import {
  abandon,
  advance,
  begin,
  buildSteps,
  complete,
  pause,
  previous,
  recordsOf,
  remainingMs,
  restore,
  resume,
  skip,
  type PersistedPlayer,
  type PlayerPlan,
} from '@/domain/session/player'

const items: RoutineItem[] = [
  {
    kind: 'exercise',
    exerciseId: 'a',
    prescription: {
      mode: 'duration',
      sets: 1,
      value: 10,
      unit: 'seconds',
      perSide: true,
    },
  },
  {
    kind: 'label',
    label: { es: 'Respira' },
    prescription: {
      mode: 'breaths',
      sets: 1,
      value: 4,
      unit: 'breaths',
      perSide: false,
    },
  },
  {
    kind: 'exercise',
    exerciseId: 'b',
    prescription: {
      mode: 'reps',
      sets: 1,
      value: 5,
      unit: 'reps',
      perSide: false,
    },
  },
]

const plan: PlayerPlan = { sessionId: 's1', items }
const steps = buildSteps(items)

describe('player machine', () => {
  it('splits per-side items into left/right steps', () => {
    expect(steps.map((step) => step.side)).toEqual([
      'left',
      'right',
      undefined,
      undefined,
    ])
    expect(steps[0]?.durationMs).toBe(10_000)
  })

  it('builds one work-only step per set and side, without rest', () => {
    const multi: RoutineItem[] = [
      {
        kind: 'exercise',
        exerciseId: 'x',
        prescription: {
          mode: 'duration',
          sets: 3,
          value: 20,
          unit: 'seconds',
          perSide: true,
          restSeconds: 30,
        },
      },
    ]
    const setSteps = buildSteps(multi)
    expect(setSteps).toHaveLength(6)
    expect(setSteps.map((step) => step.side)).toEqual([
      'left',
      'right',
      'left',
      'right',
      'left',
      'right',
    ])
    // El contador dura los segundos prescritos (20 s), sin sumar el descanso.
    expect(setSteps.every((step) => step.durationMs === 20_000)).toBe(true)
  })

  it('inserts a configurable rest step between sets (not after the last)', () => {
    const multi: RoutineItem[] = [
      {
        kind: 'exercise',
        exerciseId: 'x',
        prescription: {
          mode: 'duration',
          sets: 3,
          value: 20,
          unit: 'seconds',
          perSide: false,
        },
      },
    ]
    const withRest = buildSteps(multi, 10)
    // 3 series de trabajo + 2 descansos intermedios.
    expect(withRest.map((step) => step.isRest ?? false)).toEqual([
      false,
      true,
      false,
      true,
      false,
    ])
    expect(
      withRest
        .filter((step) => step.isRest)
        .every((step) => step.durationMs === 10_000),
    ).toBe(true)
  })

  it('keeps the user rest mode as the default', () => {
    const withRest = buildSteps(
      [
        {
          kind: 'exercise',
          exerciseId: 'x',
          prescription: {
            mode: 'reps',
            sets: 2,
            value: 5,
            unit: 'reps',
            perSide: false,
            restSeconds: 30,
          },
        },
      ],
      10,
    )
    expect(
      withRest
        .filter((step) => step.isRest)
        .map((step) => step.durationMs),
    ).toEqual([10_000])
  })

  it('uses prescribed rest in routine mode and falls back to the default', () => {
    const withRest = buildSteps(
      [
        {
          kind: 'exercise',
          exerciseId: 'x',
          prescription: {
            mode: 'reps',
            sets: 2,
            value: 5,
            unit: 'reps',
            perSide: false,
            restSeconds: 30,
          },
        },
        {
          kind: 'exercise',
          exerciseId: 'y',
          prescription: {
            mode: 'reps',
            sets: 2,
            value: 5,
            unit: 'reps',
            perSide: false,
          },
        },
      ],
      10,
      'routine',
    )
    expect(
      withRest
        .filter((step) => step.isRest)
        .map((step) => step.durationMs),
    ).toEqual([30_000, 30_000, 10_000])
  })

  it('inserts rest between exercises too', () => {
    const two: RoutineItem[] = [
      {
        kind: 'exercise',
        exerciseId: 'a',
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 10,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'b',
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 10,
          unit: 'seconds',
          perSide: false,
        },
      },
    ]
    const restSteps = buildSteps(two, 5)
    // trabajo, descanso, trabajo
    expect(restSteps.map((step) => step.isRest ?? false)).toEqual([
      false,
      true,
      false,
    ])
    expect(restSteps[1]?.durationMs).toBe(5_000)
  })

  it('computes remaining from timestamps, not cumulative decrements', () => {
    const state = begin(plan, 1_000)
    expect(remainingMs(state, steps, 1_000)).toBe(10_000)
    expect(remainingMs(state, steps, 4_000)).toBe(7_000)
  })

  it('pauses and resumes preserving the remaining time', () => {
    const running = begin(plan, 1_000)
    const paused = pause(running, steps, 4_000)
    expect(paused.status).toBe('paused')
    if (paused.status !== 'paused') return
    expect(paused.remainingMs).toBe(7_000)

    const resumed = resume(paused, steps, 20_000)
    expect(remainingMs(resumed, steps, 20_000)).toBe(7_000)
    expect(remainingMs(resumed, steps, 23_000)).toBe(4_000)
  })

  it('completes after the last step', () => {
    let state = begin(plan, 0)
    for (let index = 0; index < steps.length; index += 1) {
      state = advance(state, steps, index * 1_000)
    }
    expect(state.status).toBe('completed')
  })

  it('restores a running session adjusting for elapsed wall time', () => {
    const persisted: PersistedPlayer = {
      plan,
      status: 'running',
      stepIndex: 0,
      remainingMs: 10_000,
      savedAtMs: 1_000,
    }
    const restored = restore(persisted, steps, 5_000, 4_000)
    expect(remainingMs(restored, steps, 5_000)).toBe(7_000)
  })

  it('clamps a stale restored step to zero so the loop can advance', () => {
    const persisted: PersistedPlayer = {
      plan,
      status: 'running',
      stepIndex: 0,
      remainingMs: 5_000,
      savedAtMs: 0,
    }
    const restored = restore(persisted, steps, 1_000, 999_999)
    expect(remainingMs(restored, steps, 1_000)).toBe(0)
  })

  it('records each step outcome as completed or skipped', () => {
    let state = begin(plan, 0)
    state = advance(state, steps, 1_000)
    state = skip(state, steps, 2_000)
    expect(state.status).toBe('running')
    if (state.status !== 'running') return
    expect(state.records).toEqual([
      { stepIndex: 0, outcome: 'completed', elapsedMs: 1_000 },
      { stepIndex: 1, outcome: 'skipped', elapsedMs: 1_000 },
    ])
  })

  it('skipping past the last step completes with skipped records', () => {
    let state = begin(plan, 0)
    for (let index = 0; index < steps.length; index += 1) {
      state = skip(state, steps, index * 1_000)
    }
    expect(state.status).toBe('completed')
    if (state.status !== 'completed') return
    expect(state.records).toHaveLength(steps.length)
    expect(state.records.every((record) => record.outcome === 'skipped')).toBe(
      true,
    )
  })

  it('finishing early records the current step as skipped', () => {
    const finished = complete(begin(plan, 0), steps, 1_500)
    expect(finished.status).toBe('completed')
    if (finished.status !== 'completed') return
    expect(finished.records).toEqual([
      { stepIndex: 0, outcome: 'skipped', elapsedMs: 1_500 },
    ])
  })

  it('going back drops the record of the step being redone', () => {
    const state = advance(begin(plan, 0), steps, 1_000)
    const back = previous(state, steps, 3_000)
    expect(back.status).toBe('running')
    if (back.status !== 'running') return
    expect(back.stepIndex).toBe(0)
    expect(back.records).toHaveLength(0)
  })

  it('restores accumulated records from a persisted snapshot', () => {
    const persisted: PersistedPlayer = {
      plan,
      status: 'running',
      stepIndex: 1,
      remainingMs: 5_000,
      savedAtMs: 0,
      records: [{ stepIndex: 0, outcome: 'completed', elapsedMs: 10_000 }],
    }
    const restored = restore(persisted, steps, 1_000, 1_000)
    expect(recordsOf(restored)).toHaveLength(1)
  })

  it('abandon keeps the accumulated records', () => {
    const state = advance(begin(plan, 0), steps, 1_000)
    const abandoned = abandon(state, 'user')
    expect(abandoned.status).toBe('abandoned')
    if (abandoned.status !== 'abandoned') return
    expect(abandoned.records).toHaveLength(1)
  })
})
