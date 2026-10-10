import { describe, expect, it } from 'vitest'
import {
  diffRecommendations,
  hasChanges,
  recommendationSignature,
} from '@/domain/recommendation/diff'
import type { Recommendation } from '@/domain/recommendation/types'

const RX = {
  mode: 'reps' as const,
  sets: 1,
  value: 5,
  unit: 'reps' as const,
  perSide: false,
}

function rec(over: Partial<Recommendation> = {}): Recommendation {
  return {
    status: 'ready',
    alternatives: [],
    reasons: [],
    excludedMethods: [],
    ...over,
  }
}

function withPrimary(ids: string[], minutes = 10): Recommendation {
  return rec({
    primary: {
      id: 'p',
      titleKey: 'x',
      items: ids.map((exerciseId) => ({
        kind: 'exercise' as const,
        exerciseId,
        prescription: RX,
      })),
      estimatedMinutes: minutes,
      origin: 'generated',
    },
  })
}

describe('recommendation diff', () => {
  it('detects added, removed and duration changes', () => {
    const change = diffRecommendations(
      withPrimary(['a', 'b'], 10),
      withPrimary(['a', 'c'], 12),
    )
    expect(change.added).toEqual(['c'])
    expect(change.removed).toEqual(['b'])
    expect(change.minutes).toEqual({ from: 10, to: 12 })
    expect(hasChanges(change)).toBe(true)
  })

  it('reports no changes when the content is identical', () => {
    const a = withPrimary(['a', 'b'])
    expect(recommendationSignature(a)).toBe(
      recommendationSignature(withPrimary(['a', 'b'])),
    )
    expect(hasChanges(diffRecommendations(a, withPrimary(['a', 'b'])))).toBe(
      false,
    )
  })

  it('detects status and newly excluded methods', () => {
    const change = diffRecommendations(
      rec({ status: 'ready' }),
      rec({
        status: 'modify',
        excludedMethods: [{ method: 'eccentric', reasonKey: 'x' }],
      }),
    )
    expect(change.status).toEqual({ from: 'ready', to: 'modify' })
    expect(change.excluded).toEqual(['eccentric'])
    expect(hasChanges(change)).toBe(true)
  })
})
