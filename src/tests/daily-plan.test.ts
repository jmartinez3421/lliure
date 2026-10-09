import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { planDay } from '@/domain/planning/daily-plan'
import type { UserProfile } from '@/domain/profile/types'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}

const profile: UserProfile = {
  id: 'u1',
  sports: ['crossfit', 'kickboxing'],
  weeklySessions: { crossfit: 3, kickboxing: 2, mma: 0, hiking: 0 },
  trainingDays: ['mon', 'wed', 'fri'],
  doubleDays: ['fri'],
  weeklySchedule: {
    mon: ['crossfit'],
    tue: [],
    wed: ['kickboxing'],
    thu: [],
    fri: ['crossfit', 'kickboxing'],
    sat: [],
    sun: [],
  },
  goals: ['general-mobility'],
  equipment: ['none', 'wall', 'bench', 'band', 'bar'],
  sensitiveRegions: [],
  preferredSessionMinutes: 20,
  locale: 'es',
}

const now = new Date('2026-10-09T09:00:00.000Z')

describe('daily plan', () => {
  it('plans a complete prep routine for a training day', () => {
    const plan = planDay({
      profile,
      day: 'mon',
      activities: ['crossfit'],
      catalog,
      now,
    })
    expect(plan.routines).toHaveLength(1)
    expect(plan.routines[0]?.titleKey).toBe('plan.routine.preCrossfit')
    expect(plan.routines[0]?.items.length).toBeGreaterThanOrEqual(3)
  })

  it('plans a recovery routine on a rest day', () => {
    const plan = planDay({
      profile,
      day: 'tue',
      activities: [],
      catalog,
      now,
    })
    expect(plan.routines).toHaveLength(1)
    expect(plan.routines[0]?.titleKey).toBe('plan.routine.recovery')
  })

  it('plans one routine per activity on a double day', () => {
    const plan = planDay({
      profile,
      day: 'fri',
      activities: ['crossfit', 'kickboxing'],
      catalog,
      now,
    })
    expect(plan.routines.map((routine) => routine.titleKey)).toEqual([
      'plan.routine.preCrossfit',
      'plan.routine.preCombat',
    ])
  })

  it('is deterministic for identical inputs', () => {
    const first = planDay({
      profile,
      day: 'mon',
      activities: ['crossfit'],
      catalog,
      now,
    })
    const second = planDay({
      profile,
      day: 'mon',
      activities: ['crossfit'],
      catalog,
      now,
    })
    expect(JSON.stringify(first)).toEqual(JSON.stringify(second))
  })
})
