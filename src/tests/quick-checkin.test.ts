import { describe, expect, it } from 'vitest'
import { exercises, routines } from '@/content'
import { generateRecommendation } from '@/domain/recommendation/engine'
import { baselineCheckIn } from '@/domain/session/checkin'
import {
  moodOf,
  needsDetailedReview,
  quickCheckIn,
  type QuickMood,
} from '@/domain/session/quick-checkin'
import { buildProfile, createQuickDraft } from '@/features/onboarding/model'

const now = new Date('2026-12-23T10:00:00.000Z')
const base = baselineCheckIn({
  id: 'c1',
  createdAt: now.toISOString(),
  availableMinutes: 10,
})

describe('quickCheckIn', () => {
  it('traduce cada chip a señales del motor', () => {
    expect(quickCheckIn('great', base)).toMatchObject({
      id: 'c1',
      energy: 5,
      recovery: 5,
      stiffness: 0,
      fatigue: 0,
    })
    expect(quickCheckIn('rusty', base)).toMatchObject({
      stiffness: 8,
      fatigue: 0,
    })
    expect(quickCheckIn('drained', base)).toMatchObject({
      fatigue: 6,
      energy: 2,
      recovery: 2,
    })
  })

  it('al cambiar de chip no arrastra las señales del anterior', () => {
    const next = quickCheckIn('rusty', quickCheckIn('drained', base))
    expect(next).toEqual(quickCheckIn('rusty', base))
  })

  it.each<QuickMood>(['great', 'rusty', 'drained'])(
    'reconoce el chip %s en un check-in guardado',
    (mood) => {
      expect(moodOf(quickCheckIn(mood, base))).toBe(mood)
    },
  )

  it('no asigna chip a un check-in con dolor o con otros valores', () => {
    expect(moodOf(base)).toBeUndefined()
    expect(moodOf({ ...quickCheckIn('great', base), pain: 4 })).toBeUndefined()
  })

  it.each<[QuickMood, string]>([
    ['great', 'ready'],
    ['rusty', 'ready'],
    ['drained', 'modify'],
  ])('%s deja una rutina en estado %s', (mood, status) => {
    const result = generateRecommendation(
      {
        checkIn: quickCheckIn(mood, base),
        profile: buildProfile(createQuickDraft('es'), 'p', now.toISOString()),
        recentSessions: [],
        recentCheckIns: [],
        restrictions: [],
        focusRegions: [],
        now,
      },
      { exercises, routines },
    )
    expect(result.status).toBe(status)
    expect(result.primary?.items.length).toBeGreaterThan(0)
  })
})

describe('needsDetailedReview', () => {
  it('protege dolor, alarmas y detalle por zonas', () => {
    expect(needsDetailedReview(undefined)).toBe(false)
    expect(needsDetailedReview(quickCheckIn('drained', base))).toBe(false)
    expect(needsDetailedReview({ ...base, pain: 2 })).toBe(true)
    expect(needsDetailedReview({ ...base, painRegions: ['knee'] })).toBe(true)
    expect(needsDetailedReview({ ...base, redFlags: ['acute-pain'] })).toBe(
      true,
    )
    expect(
      needsDetailedReview({ ...base, sorenessByRegion: { knee: 3 } }),
    ).toBe(true)
    expect(
      needsDetailedReview({ ...base, stiffnessByRegion: { knee: 3 } }),
    ).toBe(true)
  })
})
