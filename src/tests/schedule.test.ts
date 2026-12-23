import { describe, expect, it } from 'vitest'
import {
  emptyWeekSchedule,
  hasTrainingSchedule,
} from '@/domain/profile/schedule'

describe('hasTrainingSchedule', () => {
  it('es falso sin agenda o solo con descanso', () => {
    expect(
      hasTrainingSchedule({
        trainingDays: [],
        weeklySchedule: emptyWeekSchedule(),
      }),
    ).toBe(false)
    expect(
      hasTrainingSchedule({
        trainingDays: [],
        weeklySchedule: { ...emptyWeekSchedule(), mon: ['rest'] },
      }),
    ).toBe(false)
  })

  it('es cierto con una actividad o con días de entreno heredados', () => {
    expect(
      hasTrainingSchedule({
        trainingDays: [],
        weeklySchedule: { ...emptyWeekSchedule(), mon: ['crossfit'] },
      }),
    ).toBe(true)
    expect(hasTrainingSchedule({ trainingDays: ['mon'] })).toBe(true)
  })
})
