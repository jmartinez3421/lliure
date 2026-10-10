import { describe, expect, it } from 'vitest'
import { computeReadiness } from '@/domain/safety/readiness'
import { DEFAULT_SAFETY_POLICY } from '@/domain/safety/types'

describe('computeReadiness', () => {
  it('forces red whenever there is a red flag', () => {
    expect(
      computeReadiness(
        { pain: 0, fatigue: 0, hasRedFlag: true },
        DEFAULT_SAFETY_POLICY,
      ),
    ).toBe('red')
  })

  it('is green at pain 2 and fatigue 4', () => {
    expect(
      computeReadiness(
        { pain: 2, fatigue: 4, hasRedFlag: false },
        DEFAULT_SAFETY_POLICY,
      ),
    ).toBe('green')
  })

  it('is amber at fatigue 6 (level 4)', () => {
    expect(
      computeReadiness(
        { pain: 0, fatigue: 6, hasRedFlag: false },
        DEFAULT_SAFETY_POLICY,
      ),
    ).toBe('amber')
  })

  it('is amber at pain 3', () => {
    expect(
      computeReadiness(
        { pain: 3, fatigue: 4, hasRedFlag: false },
        DEFAULT_SAFETY_POLICY,
      ),
    ).toBe('amber')
  })

  it('is red at pain 5', () => {
    expect(
      computeReadiness(
        { pain: 5, fatigue: 4, hasRedFlag: false },
        DEFAULT_SAFETY_POLICY,
      ),
    ).toBe('red')
  })
})
