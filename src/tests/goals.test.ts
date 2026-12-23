import { describe, expect, it } from 'vitest'
import {
  activityStreak,
  suggestDurationAdjustment,
  weekTrail,
  weeklyGoalProgress,
  weeklySummary,
} from '@/domain/profile/goals'
import type { Prescription } from '@/domain/exercise/types'
import type { SessionLog } from '@/domain/session/types'

const NOW = new Date('2026-10-09T09:00:00.000Z')

function prescription(minutes: number): Prescription {
  return {
    mode: 'duration',
    sets: minutes,
    value: 60,
    unit: 'seconds',
    perSide: false,
    restSeconds: 0,
  }
}

function session(
  id: string,
  startedAt: string,
  minutes = 10,
  skipped = false,
): SessionLog {
  const p = prescription(minutes)
  return {
    id,
    startedAt,
    completedAt: startedAt,
    plannedItems: [{ exerciseId: 'a', prescription: p }],
    completedItems: [
      {
        exerciseId: 'a',
        prescription: p,
        completedSets: skipped ? 0 : minutes,
        skipped,
      },
    ],
  }
}

describe('weekly goal progress', () => {
  it('counts sessions', () => {
    const sessions = [
      session('s1', '2026-10-06T09:00:00.000Z'),
      session('s2', '2026-10-07T09:00:00.000Z'),
    ]
    const progress = weeklyGoalProgress(sessions, NOW, {
      kind: 'sessions',
      target: 3,
    })
    expect(progress.done).toBe(2)
    expect(progress.remaining).toBe(1)
    expect(progress.met).toBe(false)
  })

  it('counts minutes', () => {
    const sessions = [
      session('s1', '2026-10-06T09:00:00.000Z', 12),
      session('s2', '2026-10-07T09:00:00.000Z', 8),
    ]
    const progress = weeklyGoalProgress(sessions, NOW, {
      kind: 'minutes',
      target: 30,
    })
    expect(progress.done).toBe(20)
    expect(progress.remaining).toBe(10)
  })
})

describe('activity streak (compassionate)', () => {
  it('counts consecutive weeks without resetting to zero', () => {
    const sessions = [
      session('s1', '2026-10-06T09:00:00.000Z'),
      session('s2', '2026-09-29T09:00:00.000Z'),
      session('s3', '2026-09-22T09:00:00.000Z'),
    ]
    const streak = activityStreak(sessions, NOW)
    expect(streak.activeWeeks).toBe(3)
    expect(streak.activeDays).toBe(1)
  })

  it('does not punish an empty current week', () => {
    const sessions = [
      session('s1', '2026-09-29T09:00:00.000Z'),
      session('s2', '2026-09-22T09:00:00.000Z'),
    ]
    expect(activityStreak(sessions, NOW).activeWeeks).toBe(2)
  })
})

describe('weekly summary', () => {
  it('suggests a concrete action', () => {
    const sessions = [
      session('s1', '2026-10-06T09:00:00.000Z'),
      session('s2', '2026-10-07T09:00:00.000Z'),
    ]
    const summary = weeklySummary(sessions, NOW, {
      kind: 'sessions',
      target: 3,
    })
    expect(summary.actionKey).toBe('progress.goal.action.close')
    expect(summary.params?.remaining).toBe(1)
  })
})

describe('duration adjustment', () => {
  it('suggests a shorter session when skips are frequent', () => {
    const sessions = [
      session('s1', '2026-10-06T09:00:00.000Z', 10, true),
      session('s2', '2026-10-07T09:00:00.000Z', 10, true),
      session('s3', '2026-10-08T09:00:00.000Z', 10, true),
    ]
    const adjustment = suggestDurationAdjustment(sessions, NOW, 20)
    expect(adjustment?.suggestedMinutes).toBe(15)
  })

  it('does nothing with few sessions', () => {
    expect(
      suggestDurationAdjustment(
        [session('s1', '2026-10-06T09:00:00.000Z')],
        NOW,
        20,
      ),
    ).toBeUndefined()
  })
})

describe('weekTrail', () => {
  // Miércoles; la semana empieza el lunes 21.
  const now = new Date(2026, 11, 23, 10)
  const on = (day: number, completed = true) =>
    ({
      id: `s${day}`,
      startedAt: new Date(2026, 11, day, 8).toISOString(),
      completedAt: completed
        ? new Date(2026, 11, day, 9).toISOString()
        : undefined,
      plannedItems: [],
      completedItems: [],
    }) satisfies SessionLog

  it('va de lunes a domingo y marca solo lo hecho', () => {
    const week = weekTrail([on(20), on(21), on(22, false)], now)
    expect(week.map((day) => day.state)).toEqual([
      'done',
      'quiet',
      'today',
      'ahead',
      'ahead',
      'ahead',
      'ahead',
    ])
    expect(week[0]!.date.getDay()).toBe(1)
  })

  it('hoy cuenta como hecho en cuanto hay sesión', () => {
    expect(weekTrail([on(23)], now)[2]).toMatchObject({
      state: 'done',
      isToday: true,
    })
  })
})
