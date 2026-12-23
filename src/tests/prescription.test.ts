import { describe, expect, it } from 'vitest'
import type { TFunction } from 'i18next'
import { formatPrescription } from '@/lib/prescription'
import {
  estimatePrescriptionSeconds,
  prescriptionMatchesMode,
} from '@/domain/exercise/prescription'
import type { Prescription } from '@/domain/exercise/types'
import { estimateRoutineSeconds } from '@/domain/routine/duration'
import { buildSteps } from '@/domain/session/player'

const base: Prescription = {
  mode: 'reps',
  sets: 2,
  value: 10,
  unit: 'reps',
  perSide: true,
  restSeconds: 15,
}

describe('prescription', () => {
  it('estimates duration including sides and rest', () => {
    // El reproductor descansa una vez por serie, no por lado (ADR 0049):
    // 2 sets * (2 sides * 10 reps * 3 s + 15 s rest) = 150 s
    expect(estimatePrescriptionSeconds(base)).toBe(150)
  })

  it('does not double the work when the exercise is not per side', () => {
    expect(estimatePrescriptionSeconds({ ...base, perSide: false })).toBe(90)
  })

  it('falls back to the profile rest when the prescription has none', () => {
    // 2 sets * (2 sides * 10 reps * 3 s + 5 s) = 130 s
    const withoutRest = { ...base, restSeconds: undefined }
    expect(estimatePrescriptionSeconds(withoutRest, 5)).toBe(130)
  })

  it('matches the time the player really takes', () => {
    const items = [
      { kind: 'exercise' as const, exerciseId: 'a', prescription: base },
      {
        kind: 'exercise' as const,
        exerciseId: 'b',
        prescription: { ...base, perSide: false },
      },
    ]
    const played = buildSteps(items, 0, 'routine').reduce(
      (total, step) => total + step.durationMs / 1000,
      0,
    )
    // El último ejercicio no tiene descanso detrás.
    expect(estimateRoutineSeconds(items)).toBe(played + 15)
  })

  it('matches mode with its unit', () => {
    expect(prescriptionMatchesMode(base)).toBe(true)
    expect(prescriptionMatchesMode({ ...base, mode: 'duration' })).toBe(false)
  })

  it('shows tempo and RPE when present', () => {
    const t = ((key: string, options?: Record<string, unknown>) =>
      options
        ? `${key}:${String(options.min)}-${String(options.max)}`
        : key) as unknown as TFunction
    const text = formatPrescription(
      { ...base, tempo: '3-1-1', targetRpe: [3, 5] },
      t,
    )
    expect(text).toContain('prescription.tempo: 3-1-1')
    expect(text).toContain('prescription.rpe:3-5')
  })
})
