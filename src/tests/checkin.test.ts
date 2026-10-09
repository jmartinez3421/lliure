import { describe, expect, it } from 'vitest'
import {
  checkInForDay,
  dailyCheckIns,
  dayKey,
  levelToScore,
  scoreToLevel,
} from '@/domain/session/checkin'
import type { DailyCheckIn } from '@/domain/session/types'

function makeCheckIn(overrides: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return {
    id: 'c1',
    createdAt: '2026-10-09T09:00:00.000Z',
    stiffness: 2,
    fatigue: 2,
    pain: 0,
    painRegions: [],
    domsRegions: [],
    redFlags: [],
    availableMinutes: 20,
    ...overrides,
  }
}

describe('check-in helpers', () => {
  it('maps the 1–5 level to the 0–10 safety scale and back', () => {
    expect([1, 2, 3, 4, 5].map(levelToScore)).toEqual([0, 2, 4, 6, 8])
    expect([0, 2, 4, 6, 8].map(scoreToLevel)).toEqual([1, 2, 3, 4, 5])
    expect(levelToScore(0)).toBe(0)
    expect(levelToScore(9)).toBe(8)
  })

  it('keys days in local time', () => {
    expect(dayKey(new Date(2026, 9, 9, 23, 30))).toBe('2026-10-09')
    expect(dayKey(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
  })

  it('finds the latest check-in of a day', () => {
    const morning = makeCheckIn({
      id: 'am',
      createdAt: new Date(2026, 9, 9, 8).toISOString(),
    })
    const evening = makeCheckIn({
      id: 'pm',
      createdAt: new Date(2026, 9, 9, 20).toISOString(),
    })
    const previous = makeCheckIn({
      id: 'prev',
      createdAt: new Date(2026, 9, 8, 9).toISOString(),
    })
    const result = checkInForDay(
      [morning, evening, previous],
      new Date(2026, 9, 9, 12),
    )
    expect(result?.id).toBe('pm')
  })

  it('reduces to one check-in per day, keeping the last', () => {
    const a = makeCheckIn({
      id: 'a',
      createdAt: new Date(2026, 9, 7, 9).toISOString(),
    })
    const b = makeCheckIn({
      id: 'b',
      createdAt: new Date(2026, 9, 8, 9).toISOString(),
    })
    const b2 = makeCheckIn({
      id: 'b2',
      createdAt: new Date(2026, 9, 8, 18).toISOString(),
    })
    const daily = dailyCheckIns([b2, a, b])
    expect(daily.map((item) => item.id)).toEqual(['a', 'b2'])
  })
})
