import { describe, expect, it } from 'vitest'
import {
  activeRestrictions,
  isRestrictionActive,
  restrictionStrategy,
} from '@/domain/profile/restrictions'
import type { Restriction } from '@/domain/profile/types'

const now = new Date('2026-10-10T12:00:00.000Z')
const base: Restriction = { id: 'r1', region: 'knee', reason: 'molestia' }

describe('restrictions', () => {
  it('is active without an expiry', () => {
    expect(isRestrictionActive(base, now)).toBe(true)
  })

  it('expires when the expiry is in the past', () => {
    expect(
      isRestrictionActive({ ...base, until: '2026-10-09T00:00:00.000Z' }, now),
    ).toBe(false)
  })

  it('stays active while the expiry is in the future', () => {
    expect(
      isRestrictionActive({ ...base, until: '2026-10-20T00:00:00.000Z' }, now),
    ).toBe(true)
  })

  it('defaults the strategy to avoid', () => {
    expect(restrictionStrategy(base)).toBe('avoid')
    expect(restrictionStrategy({ ...base, strategy: 'reduce' })).toBe('reduce')
  })

  it('filters to active restrictions', () => {
    const list: Restriction[] = [
      base,
      { ...base, id: 'r2', until: '2026-10-01T00:00:00.000Z' },
    ]
    expect(activeRestrictions(list, now).map((item) => item.id)).toEqual(['r1'])
  })
})
