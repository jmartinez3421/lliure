import { describe, expect, it } from 'vitest'
import type { TFunction } from 'i18next'
import { formatPrescription } from '@/lib/prescription'
import {
  estimatePrescriptionSeconds,
  prescriptionMatchesMode,
} from '@/domain/exercise/prescription'
import type { Prescription } from '@/domain/exercise/types'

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
    // 2 sets * 2 sides * (10 reps * 3 s + 15 s rest) = 180 s
    expect(estimatePrescriptionSeconds(base)).toBe(180)
  })

  it('does not double the work when the exercise is not per side', () => {
    expect(estimatePrescriptionSeconds({ ...base, perSide: false })).toBe(90)
  })

  it('falls back to the profile rest when the prescription has none', () => {
    // 2 sets * 2 sides * (10 reps * 3 s + 5 s) = 140 s
    const withoutRest = { ...base, restSeconds: undefined }
    expect(estimatePrescriptionSeconds(withoutRest, 5)).toBe(140)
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
