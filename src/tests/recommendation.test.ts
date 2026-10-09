import { describe, expect, it } from 'vitest'
import { es } from '@/app/i18n/locales/es'
import { contentManifest } from '@/content/content-manifest'
import { estimatePrescriptionSeconds } from '@/domain/exercise/prescription'
import { generateRecommendation } from '@/domain/recommendation/engine'
import type { Recommendation } from '@/domain/recommendation/types'
import type { RoutineExerciseItem } from '@/domain/routine/types'
import type { Exercise } from '@/domain/exercise/types'
import type { UserProfile } from '@/domain/profile/types'
import type { DailyCheckIn } from '@/domain/session/types'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}

const exercisesById = new Map(
  catalog.exercises.map((exercise) => [exercise.id, exercise]),
)

const NOON = new Date('2026-10-09T09:00:00.000Z')
const NIGHT = new Date('2026-10-09T22:00:00.000Z')

function makeCheckIn(overrides: Partial<DailyCheckIn> = {}): DailyCheckIn {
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

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    sports: ['crossfit'],
    weeklySessions: { crossfit: 3, kickboxing: 0, mma: 0, hiking: 0 },
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: [],
    goals: ['general-mobility'],
    equipment: ['none', 'wall', 'bench', 'band', 'bar'],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    ...overrides,
  }
}

function primaryExercises(result: Recommendation): Exercise[] {
  const resolved: Exercise[] = []
  for (const item of result.primary?.items ?? []) {
    if (item.kind !== 'exercise') continue
    const exercise = exercisesById.get(item.exerciseId)
    if (exercise) resolved.push(exercise)
  }
  return resolved
}

function methodsOf(result: Recommendation): string[] {
  return primaryExercises(result).flatMap((exercise) => exercise.methods)
}

describe('recommendation engine', () => {
  it('stops on a red flag', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ redFlags: ['acute-pain'] }),
        profile: makeProfile(),
        now: NOON,
      },
      catalog,
    )
    expect(result.status).toBe('stop')
    expect(result.primary).toBeUndefined()
    expect(result.safetyMessageKey).toBeDefined()
  })

  it('stops when pain is red (>= 5)', () => {
    const result = generateRecommendation(
      { checkIn: makeCheckIn({ pain: 6 }), profile: makeProfile(), now: NOON },
      catalog,
    )
    expect(result.status).toBe('stop')
  })

  it('is ready / modify / stop following pain thresholds', () => {
    const statusFor = (pain: number) =>
      generateRecommendation(
        { checkIn: makeCheckIn({ pain }), profile: makeProfile(), now: NOON },
        catalog,
      ).status

    expect([0, 1, 2].map(statusFor)).toEqual(['ready', 'ready', 'ready'])
    expect([3, 4].map(statusFor)).toEqual(['modify', 'modify'])
    expect([5, 6, 10].map(statusFor)).toEqual(['stop', 'stop', 'stop'])
  })

  it('reduces volume and excludes eccentrics at pain 4', () => {
    const result = generateRecommendation(
      { checkIn: makeCheckIn({ pain: 4 }), profile: makeProfile(), now: NOON },
      catalog,
    )
    expect(result.status).toBe('modify')
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )

    const scaled = (result.primary?.items ?? []).some((item) => {
      if (item.kind !== 'exercise') return false
      const base = exercisesById.get(item.exerciseId)?.defaultPrescription.sets
      return base !== undefined && item.prescription.sets < base
    })
    expect(scaled).toBe(true)
  })

  it('keeps it dynamic (no intense eccentric) before kickboxing with a tight adductor', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({
          painRegions: ['hip-adductors'],
          nextActivity: { kind: 'kickboxing', startsInMinutes: 120 },
          availableMinutes: 15,
        }),
        profile: makeProfile({
          sports: ['kickboxing'],
          goals: ['adductor-length'],
        }),
        now: NOON,
      },
      catalog,
    )

    expect(result.status).not.toBe('stop')
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )
    expect(methodsOf(result)).not.toContain('eccentric')
    expect(methodsOf(result)).toContain('dynamic')
    expect(
      primaryExercises(result).some((exercise) =>
        exercise.regions.includes('hip-adductors'),
      ),
    ).toBe(true)
  })

  it('targets thoracic/scapula for overhead with a pain-free shoulder', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn(),
        profile: makeProfile({
          goals: ['shoulder-flexion', 'thoracic-extension'],
        }),
        now: NOON,
      },
      catalog,
    )

    const wanted = [
      'thoracic-extension',
      'thoracic-rotation',
      'scapular-control',
      'shoulder-flexion',
      'shoulder-external-rotation',
    ]
    expect(
      primaryExercises(result).some((exercise) =>
        exercise.goals.some((goal) => wanted.includes(goal)),
      ),
    ).toBe(true)
  })

  it('keeps double days minimal', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ availableMinutes: 30 }),
        profile: makeProfile({
          trainingDays: ['fri'],
          doubleDays: ['fri'],
        }),
        now: NOON,
      },
      catalog,
    )
    expect(result.primary?.estimatedMinutes ?? 0).toBeLessThanOrEqual(10)
  })

  it('prescribes gentle static and breathing on a free night', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ availableMinutes: 15 }),
        profile: makeProfile({ goals: ['recovery'] }),
        now: NIGHT,
      },
      catalog,
    )
    expect(methodsOf(result)).toContain('static')
    expect(methodsOf(result)).toContain('breathing')
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )
  })

  it('excludes eccentrics with high calf DOMS before hiking', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({
          domsRegions: ['ankle-foot'],
          nextActivity: { kind: 'hiking', startsInMinutes: 240 },
        }),
        profile: makeProfile({ goals: ['ankle-dorsiflexion'] }),
        now: NOON,
      },
      catalog,
    )
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )
    expect(methodsOf(result)).not.toContain('eccentric')
  })

  it('moderates when pain is persistently high over recent days', () => {
    const recentCheckIns: DailyCheckIn[] = [
      makeCheckIn({ id: 'p1', createdAt: '2026-10-06T09:00:00.000Z', pain: 4 }),
      makeCheckIn({ id: 'p2', createdAt: '2026-10-07T09:00:00.000Z', pain: 4 }),
      makeCheckIn({ id: 'p3', createdAt: '2026-10-08T09:00:00.000Z', pain: 4 }),
    ]
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ id: 'today', pain: 0 }),
        profile: makeProfile(),
        recentCheckIns,
        now: NOON,
      },
      catalog,
    )
    expect(result.status).toBe('modify')
    expect(result.excludedMethods.map((entry) => entry.method)).toContain(
      'eccentric',
    )
    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.persistentPain',
    )
  })

  it('ignores the trend with too few samples', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ id: 'today', pain: 0 }),
        profile: makeProfile(),
        recentCheckIns: [
          makeCheckIn({
            id: 'p1',
            createdAt: '2026-10-08T09:00:00.000Z',
            pain: 6,
          }),
        ],
        now: NOON,
      },
      catalog,
    )
    expect(result.status).toBe('ready')
    expect(result.reasons.map((reason) => reason.key)).not.toContain(
      'recommendation.reason.persistentPain',
    )
  })

  it('emits excluded-reason keys that exist in the locales', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ domsRegions: ['ankle-foot'] }),
        profile: makeProfile(),
        now: NOON,
      },
      catalog,
    )
    expect(result.excludedMethods.length).toBeGreaterThan(0)

    const resolve = (key: string): unknown =>
      key
        .split('.')
        .reduce<unknown>(
          (node, part) =>
            node && typeof node === 'object'
              ? (node as Record<string, unknown>)[part]
              : undefined,
          es,
        )

    for (const entry of result.excludedMethods) {
      expect(entry.reasonKey.startsWith('recommendation.excludedReason.')).toBe(
        true,
      )
      expect(resolve(entry.reasonKey)).toBeTypeOf('string')
    }
  })

  it('builds complete routines with balanced time', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ availableMinutes: 20 }),
        profile: makeProfile(),
        now: NOON,
      },
      catalog,
    )

    const routines = [result.primary, ...result.alternatives].filter(
      (routine) => routine !== undefined,
    )
    expect(routines.length).toBeGreaterThan(1)

    for (const routine of routines) {
      const items = routine.items.filter(
        (item): item is RoutineExerciseItem => item.kind === 'exercise',
      )
      // Rutinas completas: nunca un único ejercicio.
      expect(items.length).toBeGreaterThanOrEqual(3)
      const durations = items.map((item) =>
        estimatePrescriptionSeconds(item.prescription),
      )
      const total = durations.reduce((sum, value) => sum + value, 0)
      // Ningún ejercicio acapara la sesión.
      for (const seconds of durations) {
        expect(seconds).toBeLessThanOrEqual(Math.max(120, total * 0.6))
      }
    }
  })

  it('labels alternatives by their real relation to the primary', () => {
    const result = generateRecommendation(
      {
        checkIn: makeCheckIn({ availableMinutes: 20 }),
        profile: makeProfile(),
        now: NOON,
      },
      catalog,
    )
    const allowed = new Set([
      'recommendation.routine.alternative',
      'recommendation.routine.alternativeShorter',
      'recommendation.routine.alternativeDifferent',
      'recommendation.routine.alternativeShorterDifferent',
    ])
    expect(result.alternatives.length).toBeGreaterThan(0)
    for (const alternative of result.alternatives) {
      expect(allowed.has(alternative.titleKey)).toBe(true)
    }
    expect(
      result.alternatives.some(
        (alternative) =>
          alternative.titleKey !== 'recommendation.routine.alternative',
      ),
    ).toBe(true)
  })

  it('is deterministic for identical inputs', () => {
    const input = {
      checkIn: makeCheckIn({ pain: 1, availableMinutes: 15 }),
      profile: makeProfile(),
      now: NOON,
    }
    const first = generateRecommendation(input, catalog)
    const second = generateRecommendation(input, catalog)
    expect(JSON.stringify(first)).toEqual(JSON.stringify(second))
  })
})
