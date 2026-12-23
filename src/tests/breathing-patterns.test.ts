import { describe, expect, it } from 'vitest'
import {
  breathingDurationMinutes,
  clampBreathPattern,
  clampCycles,
  DEFAULT_CUSTOM_PATTERN,
  patternLabel,
  validateBreathPattern,
  validateCycles,
} from '@/domain/breathing'

const BOX = {
  inhaleSeconds: 4,
  holdInSeconds: 4,
  exhaleSeconds: 4,
  holdOutSeconds: 4,
}

describe('breathing patterns', () => {
  it('sums the duration of all cycles, never below one minute', () => {
    // 4-4-4-4: 16 s por ciclo.
    expect(breathingDurationMinutes(BOX, 8)).toBe(2)
    expect(breathingDurationMinutes(BOX, 1)).toBe(1)
  })

  it('formats the pattern label with all four phases', () => {
    expect(patternLabel(BOX)).toBe('4-4-4-4')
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
