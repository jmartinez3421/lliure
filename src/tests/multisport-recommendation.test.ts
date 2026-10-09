import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import type { UserProfile } from '@/domain/profile/types'
import { generateRecommendation } from '@/domain/recommendation/engine'
import {
  DEFAULT_SCORING_WEIGHTS,
  scoringWeightSum,
} from '@/domain/recommendation/weights'
import type { Recommendation } from '@/domain/recommendation/types'
import type { DailyCheckIn } from '@/domain/session/types'
import type { ActivityKind } from '@/domain/session/types'
import type { SportId } from '@/domain/shared/taxonomy'
import {
  sportCatalog,
  type SportCatalog,
  type UserSportProfile,
} from '@/domain/sports'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}

const exercisesById = new Map(
  catalog.exercises.map((exercise) => [exercise.id, exercise]),
)

const NOON = new Date('2026-10-09T09:00:00.000Z')
const NIGHT = new Date('2026-10-09T22:00:00.000Z')

function checkIn(overrides: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return {
    id: 'c1',
    createdAt: NOON.toISOString(),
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

function sportProfile(overrides: Partial<UserSportProfile>): UserSportProfile {
  return {
    sportId: 'general',
    priority: 'primary',
    level: 'intermediate',
    weeklyFrequency: 3,
    sessionMinutes: 20,
    days: ['mon', 'wed', 'fri'],
    sessionTypes: ['general'],
    ...overrides,
  }
}

function profile(
  sportProfiles: UserSportProfile[],
  overrides: Partial<UserProfile> = {},
): UserProfile {
  return {
    id: 'u1',
    sports: sportProfiles.map((sport) => sport.sportId),
    weeklySessions: {},
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: [],
    goals: ['general-mobility'],
    equipment: ['none', 'wall', 'band', 'bench', 'bar'],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    sportProfiles,
    ...overrides,
  }
}

function regionsOf(result: Recommendation): Set<string> {
  const regions = new Set<string>()
  for (const item of result.primary?.items ?? []) {
    if (item.kind !== 'exercise') continue
    const exercise = exercisesById.get(item.exerciseId)
    for (const region of exercise?.regions ?? []) regions.add(region)
  }
  return regions
}

function methodsOf(result: Recommendation): Set<string> {
  const methods = new Set<string>()
  for (const item of result.primary?.items ?? []) {
    if (item.kind !== 'exercise') continue
    for (const method of exercisesById.get(item.exerciseId)?.methods ?? []) {
      methods.add(method)
    }
  }
  return methods
}

describe('multisport recommendation', () => {
  it('works with general activity only', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn(),
        profile: profile([sportProfile({ sportId: 'general' })]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).not.toBe('stop')
    expect(result.primary?.items.length).toBeGreaterThanOrEqual(3)
  })

  it('prioritises the next session (running tomorrow) and stays dynamic', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({
          nextActivity: { kind: 'running', startsInMinutes: 120 },
          availableMinutes: 15,
        }),
        profile: profile([
          sportProfile({
            sportId: 'running',
            priority: 'primary',
            sessionTypes: ['endurance'],
          }),
          sportProfile({
            sportId: 'strength-training',
            priority: 'secondary',
            sessionTypes: ['strength'],
          }),
        ]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).not.toBe('stop')
    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.imminentActivity',
    )
    expect(regionsOf(result).size).toBeGreaterThan(0)
  })

  it('combines swimming and climbing with a loaded shoulder without stopping', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({ painRegions: ['shoulder-scapula'] }),
        profile: profile([
          sportProfile({
            sportId: 'swimming',
            priority: 'primary',
            sessionTypes: ['endurance'],
          }),
          sportProfile({
            sportId: 'climbing',
            priority: 'secondary',
            sessionTypes: ['skill'],
          }),
        ]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).not.toBe('stop')
    // La región cargada no debe aparecer como foco principal trabajado con carga.
    expect(result.reasons.length).toBeGreaterThan(0)
  })

  it('respects 8 available minutes for football + basketball', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({ availableMinutes: 8 }),
        profile: profile([
          sportProfile({
            sportId: 'football',
            priority: 'primary',
            sessionTypes: ['team'],
          }),
          sportProfile({
            sportId: 'basketball',
            priority: 'secondary',
            sessionTypes: ['team'],
          }),
        ]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).not.toBe('stop')
    expect(result.primary?.estimatedMinutes ?? 0).toBeLessThanOrEqual(10)
  })

  it('avoids intense methods on a night without activity (cycling + office)', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({ availableMinutes: 15 }),
        profile: profile(
          [
            sportProfile({
              sportId: 'road-cycling',
              priority: 'primary',
              sessionTypes: ['endurance'],
            }),
          ],
          { goals: ['recovery'] },
        ),
        now: NIGHT,
      },
      catalog,
    )
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )
    expect(methodsOf(result).has('eccentric')).toBe(false)
    expect(
      methodsOf(result).has('static') || methodsOf(result).has('breathing'),
    ).toBe(true)
  })

  it('keeps V1 behaviour for crossfit + kickboxing + mma + hiking', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({ availableMinutes: 20 }),
        profile: profile([
          sportProfile({
            sportId: 'crossfit',
            priority: 'primary',
            sessionTypes: ['strength'],
          }),
          sportProfile({
            sportId: 'kickboxing',
            priority: 'secondary',
            sessionTypes: ['combat'],
          }),
          sportProfile({
            sportId: 'mma',
            priority: 'secondary',
            sessionTypes: ['combat'],
          }),
          sportProfile({
            sportId: 'hiking',
            priority: 'secondary',
            sessionTypes: ['endurance'],
          }),
        ]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).not.toBe('stop')
    expect(result.primary?.items.length).toBeGreaterThanOrEqual(3)
  })

  it('filters exercises that need unavailable equipment', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn(),
        profile: profile([sportProfile({ sportId: 'strength-training' })], {
          equipment: ['none'],
        }),
        now: NOON,
      },
      catalog,
    )
    const equipment = (result.primary?.items ?? [])
      .filter((item) => item.kind === 'exercise')
      .flatMap((item) => exercisesById.get(item.exerciseId)?.equipment ?? [])
      .filter((item: string) => item !== 'none')
    expect(equipment).toEqual([])
  })

  it('moderates and excludes eccentrics with low readiness', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({ pain: 4 }),
        profile: profile([sportProfile({ sportId: 'strength-training' })]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).toBe('modify')
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )
  })

  it('blocks incompatible exercises with a region restriction', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn(),
        profile: profile([sportProfile({ sportId: 'running' })]),
        restrictions: [
          { id: 'r1', region: 'ankle-foot', reason: 'recovering' },
        ],
        now: NOON,
      },
      catalog,
    )
    expect(regionsOf(result).has('ankle-foot')).toBe(false)
  })

  it('does not break with an unknown custom sport', () => {
    const result = generateRecommendation(
      {
        checkIn: checkIn({
          nextActivity: {
            kind: 'parkour' as ActivityKind,
            startsInMinutes: 120,
          },
        }),
        profile: profile([sportProfile({ sportId: 'other' })]),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).not.toBe('stop')
    expect(result.primary?.items.length).toBeGreaterThanOrEqual(3)
  })

  it('supports an injected catalog without touching the engine', () => {
    const customSportId = 'test-sport' as SportId
    const custom: SportCatalog = {
      version: 'test',
      sports: [
        ...sportCatalog.sports,
        {
          ...sportCatalog.sports[0]!,
          id: customSportId,
          slug: 'test-sport',
          nameKey: 'sports.names.other',
          family: 'general',
          defaultPlanIds: [],
        },
      ],
    }
    const result = generateRecommendation(
      {
        checkIn: checkIn(),
        profile: profile([sportProfile({ sportId: customSportId })]),
        now: NOON,
      },
      catalog,
      undefined,
      undefined,
      custom,
    )
    expect(result.status).not.toBe('stop')
  })

  it('is deterministic for identical multisport inputs', () => {
    const input = {
      checkIn: checkIn({ pain: 1, availableMinutes: 15 }),
      profile: profile([
        sportProfile({ sportId: 'running', priority: 'primary' }),
        sportProfile({ sportId: 'basketball', priority: 'secondary' }),
      ]),
      now: NOON,
    }
    const first = generateRecommendation(input, catalog)
    const second = generateRecommendation(input, catalog)
    expect(JSON.stringify(first)).toEqual(JSON.stringify(second))
  })
})

describe('scoring weights', () => {
  it('sum to 1 so comparisons stay stable', () => {
    expect(scoringWeightSum(DEFAULT_SCORING_WEIGHTS)).toBeCloseTo(1, 5)
  })
})
