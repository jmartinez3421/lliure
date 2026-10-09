import { describe, expect, it } from 'vitest'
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

  it('matches mode with its unit', () => {
    expect(prescriptionMatchesMode(base)).toBe(true)
    expect(prescriptionMatchesMode({ ...base, mode: 'duration' })).toBe(false)
  })
})
