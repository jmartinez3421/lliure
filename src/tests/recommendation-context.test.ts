import { describe, expect, it } from 'vitest'
import {
  buildRecommendationContext,
  buildRegionalReadiness,
  inferMoment,
} from '@/domain/recommendation/context'
import { hasBlockingPainFlag, toPainFlags } from '@/domain/safety/pain'
import type { DailyCheckIn } from '@/domain/session/types'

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

describe('pain flags', () => {
  it('keeps known flags and drops unknown ones', () => {
    expect(toPainFlags(['acute-pain', 'made-up', 'swelling'])).toEqual([
      'acute-pain',
      'swelling',
    ])
  })

  it('detects blocking flags', () => {
    expect(hasBlockingPainFlag(['acute-pain'])).toBe(true)
    expect(hasBlockingPainFlag(['night-pain'])).toBe(false)
    expect(hasBlockingPainFlag([])).toBe(false)
  })
})

describe('regional readiness', () => {
  it('maps DOMS and pain regions to soreness/stiffness', () => {
    const readiness = buildRegionalReadiness(
      checkIn({ domsRegions: ['ankle-foot'], painRegions: ['knee'] }),
    )
    expect(readiness.soreness['ankle-foot']).toBeGreaterThan(0)
    expect(readiness.stiffness.knee).toBeGreaterThan(0)
  })

  it('prefers explicit structured values', () => {
    const readiness = buildRegionalReadiness(
      checkIn({
        stiffnessByRegion: { 'thoracic-spine': 4 },
        sorenessByRegion: { 'hip-adductors': 5 },
      }),
    )
    expect(readiness.stiffness['thoracic-spine']).toBe(4)
    expect(readiness.soreness['hip-adductors']).toBe(5)
  })
})

describe('moment inference', () => {
  it('derives pre-workout, evening and morning', () => {
    expect(inferMoment(9, true, true, 21, 6)).toBe('pre-workout')
    expect(inferMoment(9, false, false, 21, 6)).toBe('morning')
    expect(inferMoment(22, false, false, 21, 6)).toBe('evening')
    expect(inferMoment(14, false, false, 21, 6)).toBe('standalone')
  })
})

describe('recommendation context', () => {
  it('normalizes readiness and pain flags', () => {
    const context = buildRecommendationContext(
      checkIn({
        redFlags: ['acute-pain'],
        energy: 2,
        recovery: 4,
        domsRegions: ['ankle-foot'],
      }),
      new Date(2026, 9, 9, 9, 0, 0),
      { imminent: false, nightHourStart: 21, nightHourEnd: 6 },
    )
    expect(context.painFlags).toEqual(['acute-pain'])
    expect(context.readiness.energy).toBe(2)
    expect(context.readiness.perceivedRecovery).toBe(4)
    expect(context.readiness.regional.soreness['ankle-foot']).toBeGreaterThan(0)
    expect(context.moment).toBe('morning')
  })
})
