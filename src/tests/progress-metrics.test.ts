import { describe, expect, it } from 'vitest'
import type { AssessmentResult } from '@/domain/assessment/types'
import type { Exercise } from '@/domain/exercise/types'
import {
  assessmentTrends,
  averageCheckIns,
  checkInsWithin,
  checkInTrend,
  minutesByRegion,
  pendingFollowUps,
  plannedSessionMinutes,
  postSessionAverages,
  progressInsights,
  sessionCompletionSummary,
  sessionMinutes,
  sessionTolerance,
  weeklyAdherence,
} from '@/domain/progress/metrics'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'

const prescription = {
  mode: 'reps' as const,
  sets: 2,
  value: 10,
  unit: 'reps' as const,
  perSide: false,
  restSeconds: 0,
}

const session: SessionLog = {
  id: 's1',
  startedAt: '2026-10-06T09:00:00.000Z',
  completedAt: '2026-10-06T09:10:00.000Z',
  plannedItems: [],
  completedItems: [
    { exerciseId: 'a', prescription, completedSets: 2, skipped: false },
  ],
  postPain: 2,
  postStiffness: 4,
  usefulness: 8,
}

const catalog: Exercise[] = [
  {
    id: 'a',
    slug: 'a',
    version: 1,
    name: { es: 'A' },
    aliases: [],
    summary: { es: '' },
    regions: ['hip-adductors'],
    movements: ['rotation'],
    methods: ['dynamic'],
    goals: ['hip-rotation'],
    sports: ['crossfit'],
    timing: ['dedicated'],
    equipment: ['none'],
    instructions: { es: ['x'] },
    cues: { es: [] },
    commonMistakes: { es: [] },
    regressions: [],
    progressions: [],
    stopSignals: { es: [] },
    contraindicationTags: [],
    defaultPrescription: prescription,
    evidence: [{ level: 'low' }],
    media: [],
  },
]

describe('progress metrics', () => {
  it('estimates session minutes from completed items', () => {
    // 2 sets * (10 reps * 3 s) = 60 s -> 1 min
    expect(sessionMinutes(session)).toBe(1)
  })

  it('aggregates minutes by region', () => {
    const regions = minutesByRegion([session], catalog)
    expect(regions).toEqual([{ region: 'hip-adductors', minutes: 1 }])
  })

  it('counts only completed volume for a partial session', () => {
    const partial: SessionLog = {
      ...session,
      id: 's-partial',
      completedItems: [
        {
          exerciseId: 'a',
          prescription,
          completedSets: 1,
          skipped: false,
          completedSeconds: 60,
        },
        { exerciseId: 'a', prescription, completedSets: 2, skipped: true },
      ],
    }
    // 60 s completados -> 1 min; el item saltado no aporta volumen.
    expect(sessionMinutes(partial)).toBe(1)
    expect(minutesByRegion([partial], catalog)).toEqual([
      { region: 'hip-adductors', minutes: 1 },
    ])
  })

  it('computes planned minutes separately from executed', () => {
    const planned: SessionLog = {
      ...session,
      plannedItems: [{ exerciseId: 'a', prescription }],
      completedItems: [],
    }
    expect(plannedSessionMinutes(planned)).toBe(1)
    expect(sessionMinutes(planned)).toBe(0)
  })

  it('measures tolerance (skip rate)', () => {
    const partial: SessionLog = {
      ...session,
      completedItems: [
        { exerciseId: 'a', prescription, completedSets: 2, skipped: false },
        { exerciseId: 'a', prescription, completedSets: 0, skipped: true },
      ],
    }
    const tolerance = sessionTolerance([partial])
    expect(tolerance.plannedItems).toBe(2)
    expect(tolerance.skippedItems).toBe(1)
    expect(tolerance.skipRate).toBe(0.5)
  })

  it('produces data-backed insights', () => {
    const insights = progressInsights(
      [session],
      new Date('2026-10-09T12:00:00.000Z'),
    )
    expect(
      insights.some(
        (insight) => insight.key === 'progress.insights.weekSessions',
      ),
    ).toBe(true)
    expect(
      insights.every((insight) => Object.keys(insight.data).length > 0),
    ).toBe(true)
  })

  it('does not mix assessment protocol versions', () => {
    const results: AssessmentResult[] = [
      {
        id: 'r1',
        protocolId: 'x',
        protocolVersion: 1,
        performedAt: '2026-10-01T00:00:00.000Z',
        value: 10,
        unit: 'cm',
        pain: 0,
        warmedUp: false,
      },
      {
        id: 'r2',
        protocolId: 'x',
        protocolVersion: 2,
        performedAt: '2026-10-02T00:00:00.000Z',
        value: 12,
        unit: 'cm',
        pain: 0,
        warmedUp: false,
      },
    ]
    const trends = assessmentTrends(results)
    expect(trends).toHaveLength(2)
    expect(trends.every((trend) => trend.points.length === 1)).toBe(true)
  })

  it('summarises completion statuses, including legacy logs', () => {
    const legacy: SessionLog = {
      ...session,
      completedItems: [
        { exerciseId: 'a', prescription, completedSets: 2, skipped: false },
        { exerciseId: 'a', prescription, completedSets: 0, skipped: true },
      ],
    }
    expect(sessionCompletionSummary(legacy)).toEqual({
      total: 2,
      completed: 1,
      partial: 0,
      skipped: 1,
      substituted: 0,
    })
  })

  it('groups assessment results into trends', () => {
    const results: AssessmentResult[] = [
      {
        id: 'r1',
        protocolId: 'knee-to-wall',
        protocolVersion: 1,
        performedAt: '2026-10-01T00:00:00.000Z',
        side: 'left',
        value: 9,
        unit: 'cm',
        pain: 0,
        warmedUp: true,
      },
      {
        id: 'r2',
        protocolId: 'knee-to-wall',
        protocolVersion: 1,
        performedAt: '2026-10-08T00:00:00.000Z',
        side: 'left',
        value: 11,
        unit: 'cm',
        pain: 0,
        warmedUp: true,
      },
    ]
    const trends = assessmentTrends(results)
    expect(trends).toHaveLength(1)
    expect(trends[0]?.points.map((point) => point.value)).toEqual([9, 11])
  })

  it('lists only pending 24 h follow-ups', () => {
    const now = new Date('2026-10-09T12:00:00.000Z')
    const pending = {
      ...session,
      id: 's-pending',
      completedAt: '2026-10-08T09:00:00.000Z',
    }
    const done = {
      ...session,
      id: 's-done',
      completedAt: '2026-10-08T09:00:00.000Z',
      followUp24h: {
        recordedAt: '2026-10-09T09:00:00.000Z',
        pain: 1,
        stiffness: 2,
      },
    }
    const tooRecent = {
      ...session,
      id: 's-recent',
      completedAt: '2026-10-09T11:00:00.000Z',
    }
    const result = pendingFollowUps([pending, done, tooRecent], now)
    expect(result.map((item) => item.id)).toEqual(['s-pending'])
  })

  it('buckets sessions per week', () => {
    const now = new Date('2026-10-09T12:00:00.000Z')
    const weeks = weeklyAdherence([session], now, 4)
    expect(weeks).toHaveLength(4)
    const current = weeks.find((week) => week.weekStart === '2026-10-05')
    expect(current?.sessions).toBe(1)
  })

  it('averages post-session ratings', () => {
    const averages = postSessionAverages([session])
    expect(averages.avgPain).toBe(2)
    expect(averages.avgStiffness).toBe(4)
    expect(averages.avgUsefulness).toBe(8)
  })

  it('summarises the check-in evolution', () => {
    const makeCheckIn = (
      id: string,
      date: Date,
      pain: number,
      fatigue: number,
    ): DailyCheckIn => ({
      id,
      createdAt: date.toISOString(),
      pain,
      fatigue,
      stiffness: 2,
      painRegions: [],
      domsRegions: [],
      redFlags: [],
      availableMinutes: 20,
    })

    const checkIns = [
      makeCheckIn('a', new Date(2026, 9, 1), 0, 2),
      makeCheckIn('b', new Date(2026, 9, 2), 4, 4),
      makeCheckIn('c', new Date(2026, 9, 8), 6, 4),
    ]

    const points = checkInTrend(checkIns)
    expect(points.map((point) => point.date)).toEqual([
      '2026-10-01',
      '2026-10-02',
      '2026-10-08',
    ])

    const lastSevenDays = checkInsWithin(points, new Date(2026, 9, 9), 7)
    expect(lastSevenDays.map((point) => point.date)).toEqual(['2026-10-08'])

    const averages = averageCheckIns(lastSevenDays)
    expect(averages.count).toBe(1)
    expect(averages.avgPain).toBe(6)
    expect(averages.avgFatigue).toBe(4)
  })
})
