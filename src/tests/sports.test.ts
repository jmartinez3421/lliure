import { describe, expect, it } from 'vitest'
import { assessments } from '@/content'
import { routines } from '@/content/routines/routines'
import {
  assessmentIdsForSport,
  combineSportDemands,
  deriveUserSportProfiles,
  indexSports,
  migrateProfileToMultisport,
  migrateProfilesToMultisport,
  normalizeWeights,
  sameFamily,
  sportCatalog,
  sportForActivity,
  sportNameKey,
  suggestedAssessmentIds,
  topRegions,
  type UserSportProfile,
} from '@/domain/sports'
import type { UserProfile } from '@/domain/profile/types'

function profile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    sports: ['running', 'strength-training'],
    weeklySessions: { running: 3, 'strength-training': 2 },
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: [],
    goals: ['general-mobility'],
    equipment: ['none'],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    ...overrides,
  }
}

function userSport(overrides: Partial<UserSportProfile>): UserSportProfile {
  return {
    sportId: 'running',
    priority: 'primary',
    level: 'intermediate',
    weeklyFrequency: 3,
    sessionMinutes: 20,
    days: ['mon'],
    sessionTypes: ['endurance'],
    ...overrides,
  }
}

describe('sport catalog', () => {
  it('has unique ids and slugs', () => {
    const ids = sportCatalog.sports.map((sport) => sport.id)
    const slugs = sportCatalog.sports.map((sport) => sport.slug)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('keeps the four original sports with the same ids', () => {
    const ids = new Set(sportCatalog.sports.map((sport) => sport.id))
    for (const id of ['crossfit', 'kickboxing', 'mma', 'hiking']) {
      expect(ids.has(id as (typeof sportCatalog.sports)[number]['id'])).toBe(
        true,
      )
    }
  })

  it('exposes a name key for every sport', () => {
    for (const sport of sportCatalog.sports) {
      expect(sport.nameKey.startsWith('sports.names.')).toBe(true)
      expect(sport.descriptionKey.startsWith('sports.families.')).toBe(true)
    }
  })

  it('keeps demand weights within 0–1', () => {
    for (const sport of sportCatalog.sports) {
      for (const value of Object.values(sport.regionDemands)) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
      for (const value of Object.values(sport.movementDemands)) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
    }
  })

  it('references only existing plans', () => {
    const planIds = new Set(routines.map((routine) => routine.id))
    for (const sport of sportCatalog.sports) {
      for (const planId of sport.defaultPlanIds) {
        expect(planIds.has(planId)).toBe(true)
      }
    }
  })

  it('covers every family with at least one plan', () => {
    const planIds = new Set(routines.map((routine) => routine.id))
    for (const sport of sportCatalog.sports) {
      expect(sport.defaultPlanIds.some((id) => planIds.has(id))).toBe(true)
    }
  })

  it('references only existing assessment protocols', () => {
    const ids = new Set(assessments.map((assessment) => assessment.id))
    for (const sport of sportCatalog.sports) {
      for (const assessmentId of sport.suggestedAssessments) {
        expect(ids.has(assessmentId)).toBe(true)
      }
    }
  })

  it('unions suggested assessments across sports', () => {
    const ids = suggestedAssessmentIds(sportCatalog, ['running', 'football'])
    expect(ids).toContain('knee-to-wall')
    expect(ids).toContain('adductor-squeeze')
    expect(assessmentIdsForSport(sportCatalog, 'golf')).toContain(
      'thoracic-rotation',
    )
  })
})

describe('demand normalization', () => {
  it('normalizes weights by their maximum', () => {
    expect(normalizeWeights({ a: 2, b: 1, c: 0 })).toEqual({
      a: 1,
      b: 0.5,
      c: 0,
    })
  })

  it('returns an empty map for non-positive inputs', () => {
    expect(normalizeWeights({ a: 0 })).toEqual({})
  })
})

describe('multisport demand combination', () => {
  it('merges shared demands instead of concatenating', () => {
    const vector = combineSportDemands(
      [
        userSport({ sportId: 'running', priority: 'primary' }),
        userSport({
          sportId: 'football',
          priority: 'secondary',
          weeklyFrequency: 1,
        }),
      ],
      sportCatalog,
    )
    // La demanda de tobillo aparece en ambos y no debe duplicar la clave.
    expect(Object.keys(vector.regions)).not.toContain('ankle-foot,ankle-foot')
    expect(vector.regions['ankle-foot']).toBeGreaterThan(0)
  })

  it('weights primary sports above secondary ones', () => {
    const primaryOnly = combineSportDemands(
      [
        userSport({
          sportId: 'running',
          priority: 'primary',
          weeklyFrequency: 4,
        }),
      ],
      sportCatalog,
    )
    const withSecondary = combineSportDemands(
      [
        userSport({
          sportId: 'running',
          priority: 'primary',
          weeklyFrequency: 4,
        }),
        userSport({
          sportId: 'golf',
          priority: 'secondary',
          weeklyFrequency: 1,
        }),
      ],
      sportCatalog,
    )
    // Al añadir un secundario, la cuota de tobillo del running baja o se mantiene.
    expect(withSecondary.regions['ankle-foot'] ?? 0).toBeLessThanOrEqual(
      (primaryOnly.regions['ankle-foot'] ?? 0) + 0.0001,
    )
  })

  it('selects the most demanded regions', () => {
    const vector = combineSportDemands(
      [userSport({ sportId: 'swimming', priority: 'primary' })],
      sportCatalog,
    )
    const regions = topRegions(vector, 3)
    expect(regions).toContain('shoulder-scapula')
  })
})

describe('profile derivation and migration', () => {
  it('derives user sport profiles from a V1 profile', () => {
    const derived = deriveUserSportProfiles(profile(), sportCatalog)
    expect(derived).toHaveLength(2)
    expect(derived[0]?.sportId).toBe('running')
    expect(derived[0]?.priority).toBe('primary')
    expect(derived[1]?.priority).toBe('secondary')
  })

  it('prefers existing sportProfiles when present', () => {
    const existing = [userSport({ sportId: 'golf' })]
    const derived = deriveUserSportProfiles(
      profile({ sportProfiles: existing }),
      sportCatalog,
    )
    expect(derived).toBe(existing)
  })

  it('migrates a profile idempotently without dropping data', () => {
    const legacy = profile()
    const migrated = migrateProfileToMultisport(legacy)
    expect(migrated.sportProfiles).toHaveLength(2)
    // Los campos de la V1 se conservan.
    expect(migrated.sports).toEqual(legacy.sports)
    expect(migrated.weeklySessions).toEqual(legacy.weeklySessions)

    const again = migrateProfileToMultisport(migrated)
    expect(again).toBe(migrated)
  })

  it('migrates a list without mutating the originals', () => {
    const list = [profile({ id: 'a' }), profile({ id: 'b' })]
    const migrated = migrateProfilesToMultisport(list)
    expect(list.every((item) => item.sportProfiles === undefined)).toBe(true)
    expect(migrated.every((item) => item.sportProfiles?.length)).toBe(true)
  })
})

describe('catalog lookups', () => {
  it('resolves sports by id and slug', () => {
    expect(sportForActivity(sportCatalog, 'road-cycling')?.id).toBe(
      'road-cycling',
    )
  })

  it('returns undefined for unknown activities', () => {
    expect(sportForActivity(sportCatalog, 'parkour')).toBeUndefined()
    expect(sportNameKey(sportCatalog, 'parkour')).toBe('sports.names.other')
  })

  it('indexes sports by id', () => {
    const index = indexSports(sportCatalog)
    expect(index.get('mma')?.family).toBe('combat')
  })

  it('finds sports that share a family', () => {
    const family = sameFamily(sportCatalog, 'football')
    expect(family.map((sport) => sport.id)).toContain('basketball')
  })
})
