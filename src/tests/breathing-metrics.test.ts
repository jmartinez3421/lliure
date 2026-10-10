import { describe, expect, it } from 'vitest'
import {
  breathingMinutesByDay,
  breathingSeries,
  breathingWindow,
  breathingWindowTotal,
  canGoBackInTime,
  earliestBreathingDate,
} from '@/domain/breathing'
import type { BreathingSessionLog } from '@/domain/breathing/types'

function log(
  id: string,
  date: Date,
  minutes: number,
  mode: BreathingSessionLog['mode'] = 'box',
): BreathingSessionLog {
  return {
    id,
    mode,
    custom: mode === 'custom',
    startedAt: date.toISOString(),
    completedAt: date.toISOString(),
    minutes,
    cyclesCompleted: 1,
    cyclesPlanned: 1,
    completed: true,
  }
}

const now = new Date(2026, 9, 9, 12, 0, 0) // 9 oct 2026, hora local.

describe('breathing metrics', () => {
  it('aggregates minutes per local day, summing multiple sessions', () => {
    const sessions = [
      log('a', new Date(2026, 9, 9, 8), 3),
      log('b', new Date(2026, 9, 9, 20), 4, '478'),
      log('c', new Date(2026, 9, 7, 9), 2),
    ]
    const totals = breathingMinutesByDay(sessions)
    expect(totals.get('2026-10-09')).toBe(7)
    expect(totals.get('2026-10-07')).toBe(2)
    expect(totals.get('2026-10-08')).toBeUndefined()
  })

  it('fills the series with zero days for the selected window', () => {
    const sessions = [log('a', new Date(2026, 9, 9, 8), 5)]
    const { start, end } = breathingWindow(now, '7', 0, sessions)
    const days = breathingSeries(sessions, start, end)
    expect(days).toHaveLength(7)
    expect(days[days.length - 1]?.minutes).toBe(5)
    expect(days.filter((day) => day.minutes === 0)).toHaveLength(6)
    expect(breathingWindowTotal(days)).toBe(5)
  })

  it('navigates backwards one window at a time', () => {
    const current = breathingWindow(now, '7', 0)
    const previous = breathingWindow(now, '7', 1)
    expect(previous.end.getTime()).toBeLessThan(current.start.getTime())
    // La ventana anterior termina justo antes de la actual.
    expect(previous.end.getTime()).toBe(
      new Date(current.start.getTime() - 1).setHours(23, 59, 59, 999),
    )
  })

  it('supports 30-day and 90-day windows', () => {
    const month = breathingWindow(now, '30', 0)
    const quarter = breathingWindow(now, '90', 0)
    expect(breathingSeries([], month.start, month.end)).toHaveLength(30)
    expect(breathingSeries([], quarter.start, quarter.end)).toHaveLength(90)
  })

  it('covers the full history when range is all', () => {
    const sessions = [log('old', new Date(2026, 0, 15, 10), 4)]
    const { start, end } = breathingWindow(now, 'all', 0, sessions)
    const days = breathingSeries(sessions, start, end)
    expect(days.length).toBeGreaterThan(200)
    expect(days[0]?.date).toBe('2026-01-15')
    expect(days[days.length - 1]?.date).toBe('2026-10-09')
  })

  it('only allows going back while earlier history exists', () => {
    const sessions = [log('a', new Date(2026, 9, 9, 8), 5)]
    const current = breathingWindow(now, '7', 0, sessions)
    expect(canGoBackInTime(sessions, current.start)).toBe(false)
    expect(earliestBreathingDate(sessions)).toEqual(new Date(2026, 9, 9, 8))

    const older = [log('b', new Date(2026, 8, 1, 8), 5)]
    const currentOlder = breathingWindow(now, '7', 0, older)
    expect(canGoBackInTime(older, currentOlder.start)).toBe(true)
  })

  it('returns no earliest date without sessions', () => {
    expect(earliestBreathingDate([])).toBeUndefined()
    expect(canGoBackInTime([], now)).toBe(false)
  })
})
