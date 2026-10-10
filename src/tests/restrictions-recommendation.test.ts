import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import type { Exercise } from '@/domain/exercise/types'
import type { Restriction, UserProfile } from '@/domain/profile/types'
import { generateRecommendation } from '@/domain/recommendation/engine'
import type { Recommendation } from '@/domain/recommendation/types'
import type { DailyCheckIn } from '@/domain/session/types'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}
const byId = new Map(
  catalog.exercises.map((exercise) => [exercise.id, exercise]),
)
const NOON = new Date('2026-10-09T09:00:00.000Z')
const HEAVY = ['eccentric', 'loaded-rom', 'loaded-stretch']

function checkIn(overrides: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return {
    id: 'c1',
    createdAt: '2026-10-09T09:00:00.000Z',
    stiffness: 2,
    fatigue: 3,
    pain: 0,
    painRegions: [],
    domsRegions: [],
    redFlags: [],
    availableMinutes: 20,
    ...overrides,
  }
}

function profile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    sports: ['crossfit'],
    weeklySessions: { crossfit: 3 },
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: [],
    goals: ['general-mobility'],
    equipment: [
      'none',
      'wall',
      'bench',
      'band',
      'bar',
      'box',
      'chair',
      'kettlebell',
      'dumbbell',
      'foam-roller',
      'pull-up-bar',
      'steps',
      'towel',
      'slider',
      'mat',
      'pvc',
    ],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    ...overrides,
  }
}

function primary(result: Recommendation): Exercise[] {
  const resolved: Exercise[] = []
  for (const item of result.primary?.items ?? []) {
    if (item.kind !== 'exercise') continue
    const exercise = byId.get(item.exerciseId)
    if (exercise) resolved.push(exercise)
  }
  return resolved
}

describe('restrictions in the engine', () => {
  it('excludes an avoided region from the primary routine', () => {
    const restrictions: Restriction[] = [
      { id: 'r', region: 'thoracic-spine', reason: 'x', strategy: 'avoid' },
    ]
    const result = generateRecommendation(
      { checkIn: checkIn(), profile: profile(), restrictions, now: NOON },
      catalog,
    )
    expect(
      primary(result).some((e) => e.regions.includes('thoracic-spine')),
    ).toBe(false)
    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.restriction',
    )
  })

  it('reduces heavy methods on a reduced region but allows gentle work', () => {
    const restrictions: Restriction[] = [
      { id: 'r', region: 'ankle-foot', reason: 'x', strategy: 'reduce' },
    ]
    const result = generateRecommendation(
      { checkIn: checkIn(), profile: profile(), restrictions, now: NOON },
      catalog,
    )
    const violates = primary(result).some(
      (exercise) =>
        exercise.regions.includes('ankle-foot') &&
        exercise.methods.some((method) => HEAVY.includes(method)),
    )
    expect(violates).toBe(false)
  })

  it('ignores an expired restriction', () => {
    const restrictions: Restriction[] = [
      {
        id: 'r',
        region: 'thoracic-spine',
        reason: 'x',
        strategy: 'avoid',
        until: '2026-10-01T00:00:00.000Z',
      },
    ]
    const result = generateRecommendation(
      { checkIn: checkIn(), profile: profile(), restrictions, now: NOON },
      catalog,
    )
    expect(result.reasons.map((reason) => reason.key)).not.toContain(
      'recommendation.reason.restriction',
    )
  })

  it('moderates the session when energy or recovery is low', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({ energy: 1, recovery: 1 }),
        profile: profile(),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).toBe('modify')
    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.lowReadiness',
    )
  })
})
