import { describe, expect, it } from 'vitest'
import {
  breathingDurationMinutes,
  breathingDurationMs,
  breathingLogFromRun,
  breathingStepsPerCycle,
  buildBreathingSteps,
  clampBreathPattern,
  clampCycles,
  DEFAULT_CUSTOM_PATTERN,
  fixedBreathingPreset,
  patternLabel,
  validateBreathPattern,
  validateCycles,
} from '@/domain/breathing'
import { elapsedBreathingMs } from '@/domain/breathing/player'
import type { BreathingPlan } from '@/domain/breathing/types'
import {
  advance,
  begin,
  pause,
  remainingMs,
  resume,
  type PlayerState,
} from '@/domain/session/player'

describe('breathing patterns', () => {
  it('builds one sequence of four phases for box breathing', () => {
    const steps = buildBreathingSteps(fixedBreathingPreset('box').pattern, 1)
    expect(steps.map((step) => step.phase)).toEqual([
      'inhale',
      'hold-in',
      'exhale',
      'hold-out',
    ])
    expect(steps.every((step) => step.durationMs === 4_000)).toBe(true)
  })

  it('omits zero-second phases (4-7-8 has no empty hold)', () => {
    const steps = buildBreathingSteps(fixedBreathingPreset('478').pattern, 1)
    expect(steps.map((step) => step.phase)).toEqual([
      'inhale',
      'hold-in',
      'exhale',
    ])
    expect(steps[0]?.durationMs).toBe(4_000)
    expect(steps[1]?.durationMs).toBe(7_000)
    expect(steps[2]?.durationMs).toBe(8_000)
  })

  it('favours a longer exhale in the relaxation pattern', () => {
    const pattern = fixedBreathingPreset('relax').pattern
    expect(pattern.exhaleSeconds).toBeGreaterThan(pattern.inhaleSeconds)
    expect(breathingStepsPerCycle(pattern)).toBe(3)
  })

  it('sums total duration across cycles', () => {
    const box = fixedBreathingPreset('box').pattern
    // 4+4+4+4 = 16 s por ciclo.
    expect(breathingDurationMs(box, 8)).toBe(128_000)
    expect(breathingDurationMinutes(box, 8)).toBe(2)
    // 4-7-8: 19 s por ciclo.
    expect(breathingDurationMs(fixedBreathingPreset('478').pattern, 6)).toBe(
      114_000,
    )
  })

  it('formats the pattern label with all four phases', () => {
    expect(patternLabel(fixedBreathingPreset('box').pattern)).toBe('4-4-4-4')
    expect(patternLabel(fixedBreathingPreset('478').pattern)).toBe('4-7-8-0')
  })

  it('clamps patterns and cycles to sensible limits', () => {
    expect(
      clampBreathPattern({
        inhaleSeconds: 0,
        holdInSeconds: -5,
        exhaleSeconds: 200,
        holdOutSeconds: 3,
      }),
    ).toEqual({
      inhaleSeconds: 1,
      holdInSeconds: 0,
      exhaleSeconds: 60,
      holdOutSeconds: 3,
    })
    expect(clampCycles(0)).toBe(1)
    expect(clampCycles(999)).toBe(120)
  })

  it('rejects unsafe patterns and cycle counts with i18n keys', () => {
    expect(
      validateBreathPattern({
        inhaleSeconds: 0,
        holdInSeconds: 0,
        exhaleSeconds: 4,
        holdOutSeconds: 0,
      }),
    ).toContain('breathing.validation.inhaleRange')
    expect(
      validateBreathPattern({
        inhaleSeconds: 30,
        holdInSeconds: 30,
        exhaleSeconds: 30,
        holdOutSeconds: 60,
      }),
    ).toContain('breathing.validation.cycleTooLong')
    expect(validateCycles(0)).toEqual(['breathing.validation.cyclesRange'])
    expect(validateCycles(10)).toEqual([])
    expect(validateBreathPattern(DEFAULT_CUSTOM_PATTERN)).toEqual([])
  })
})

describe('breathing player', () => {
  const plan: BreathingPlan = {
    sessionId: 'b1',
    mode: 'box',
    custom: false,
    presetId: 'box',
    presetNameKey: 'breathing.presets.box.name',
    pattern: fixedBreathingPreset('box').pattern,
    cycles: 2,
  }
  const steps = buildBreathingSteps(plan.pattern, plan.cycles)

  it('builds steps compatible with the shared session machine', () => {
    const state = begin(plan, 1_000)
    expect(remainingMs(state, steps, 1_000)).toBe(4_000)
    expect(remainingMs(state, steps, 3_000)).toBe(2_000)
  })

  it('pauses and resumes preserving the remaining time', () => {
    const running = begin(plan, 0)
    const paused = pause(running, steps, 1_500)
    expect(paused.status).toBe('paused')
    const resumed = resume(paused, steps, 10_000)
    expect(remainingMs(resumed, steps, 10_000)).toBe(2_500)
    expect(remainingMs(resumed, steps, 12_000)).toBe(500)
  })

  it('measures elapsed practice across completed steps', () => {
    let state = begin(plan, 0)
    state = advance(state, steps, 4_000)
    // Un paso completo (4 s) más 1 s del actual.
    expect(elapsedBreathingMs(state, steps, 5_000)).toBe(5_000)
  })

  it('reports the full duration for a completed run', () => {
    const completed: PlayerState = {
      status: 'completed',
      sessionId: 'b1',
      records: [],
    }
    expect(elapsedBreathingMs(completed, steps, 0)).toBe(
      breathingDurationMs(plan.pattern, plan.cycles),
    )
  })

  it('turns a completed run into a session log', () => {
    const log = breathingLogFromRun({
      plan,
      stepIndex: steps.length,
      elapsedMs: 130_000,
      completed: true,
      startedAt: '2026-10-09T08:00:00.000Z',
      nowIso: '2026-10-09T08:03:00.000Z',
    })
    expect(log?.completed).toBe(true)
    expect(log?.minutes).toBe(2)
    expect(log?.cyclesCompleted).toBe(2)
    expect(log?.cyclesPlanned).toBe(2)
    expect(log?.presetNameKey).toBe('breathing.presets.box.name')
  })

  it('records partial runs with completed cycles only', () => {
    // 5 pasos completados en un patrón de 4 pasos por ciclo = 1 ciclo.
    const log = breathingLogFromRun({
      plan,
      stepIndex: 5,
      elapsedMs: 60_000,
      completed: false,
      startedAt: '2026-10-09T08:00:00.000Z',
      nowIso: '2026-10-09T08:01:00.000Z',
    })
    expect(log?.completed).toBe(false)
    expect(log?.cyclesCompleted).toBe(1)
    expect(log?.completedAt).toBeUndefined()
  })

  it('ignores accidental starts under the minimum threshold', () => {
    const log = breathingLogFromRun({
      plan,
      stepIndex: 0,
      elapsedMs: 1_000,
      completed: false,
      startedAt: '2026-10-09T08:00:00.000Z',
      nowIso: '2026-10-09T08:00:01.000Z',
    })
    expect(log).toBeUndefined()
  })
})
