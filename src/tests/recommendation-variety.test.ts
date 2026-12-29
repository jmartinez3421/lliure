import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { generateRecommendation } from '@/domain/recommendation/engine'
import { DEFAULT_RECOMMENDATION_POLICY as policy } from '@/domain/recommendation/policy'
import type { ThemeId } from '@/domain/recommendation/themes'
import type { GeneratedRoutine } from '@/domain/recommendation/types'
import { baselineCheckIn } from '@/domain/session/checkin'
import type { UserProfile } from '@/domain/profile/types'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import {
  simulateMonth,
  sport,
  type MonthOptions,
  type SimulatedDay,
} from './fixtures/training-month'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}
const byId = new Map(catalog.exercises.map((item) => [item.id, item]))
const NOW = new Date(2026, 9, 9, 17)

type Expected = {
  /** Mínimo de ejercicios distintos por semana. */
  weekly: number
  options: MonthOptions
}

const PROFILES: Record<string, Expected> = {
  'recién llegado, 10 min sin material': {
    weekly: 16,
    options: { minutes: 10, goals: ['general-mobility'], equipment: ['none'] },
  },
  'cuello, 5 min': {
    weekly: 9,
    options: {
      minutes: 5,
      goals: ['neck-control'],
      equipment: ['none', 'wall', 'chair'],
    },
  },
  'running principiante, 20 min': {
    weekly: 30,
    options: {
      minutes: 20,
      sports: [sport('running', 'beginner')],
      goals: ['knee-control'],
      equipment: ['none', 'wall', 'band'],
    },
  },
  'fuerza avanzado, 30 min': {
    weekly: 35,
    options: {
      minutes: 30,
      sports: [sport('strength-training', 'advanced')],
      goals: ['end-range-strength'],
      equipment: ['none', 'wall', 'band', 'bench', 'box', 'dumbbell'],
    },
  },
  'noche, 10 min': {
    weekly: 16,
    options: {
      minutes: 10,
      hour: 22,
      sports: [sport('general')],
      goals: ['recovery'],
      equipment: ['none', 'wall'],
    },
  },
  'crossfit con agenda, 10 min': {
    weekly: 20,
    options: {
      minutes: 10,
      sports: [sport('crossfit')],
      goals: ['general-mobility'],
      equipment: ['none', 'wall', 'band', 'dumbbell', 'bench'],
      schedule: { mon: 'crossfit', wed: 'crossfit', fri: 'crossfit' },
    },
  },
  'baloncesto con dolor de rodilla, 20 min': {
    weekly: 25,
    options: {
      minutes: 20,
      sports: [sport('basketball')],
      goals: ['knee-control'],
      equipment: ['none', 'wall', 'band'],
      checkIn: { pain: 2, painRegions: ['knee'] },
    },
  },
}

const ids = (day: SimulatedDay) => day.exercises.map((item) => item.id)

/** Días en que aparece cada ejercicio dentro de una ventana. */
function daysPerExercise(days: SimulatedDay[]): Map<string, number> {
  const count = new Map<string, number>()
  for (const id of days.flatMap(ids)) count.set(id, (count.get(id) ?? 0) + 1)
  return count
}

describe.each(Object.entries(PROFILES))(
  'four weeks of training: %s',
  (_name, { weekly, options }) => {
    const days = simulateMonth(options)
    const weeks = [0, 1, 2, 3].map((week) => days.slice(week * 7, week * 7 + 7))

    it('uses enough different exercises every week', () => {
      for (const week of weeks) {
        expect(new Set(week.flatMap(ids)).size).toBeGreaterThanOrEqual(weekly)
      }
    })

    it('barely repeats what was done the day before', () => {
      const repeated = days.slice(1).map((day, index) => {
        const previous = days[index]
        if (!previous) return 0
        const before = new Set(ids(previous))
        return ids(day).filter((id) => before.has(id)).length / ids(day).length
      })
      expect(Math.max(...repeated)).toBeLessThanOrEqual(0.4)
    })

    it('never repeats an exercise more than five days a week', () => {
      for (let start = 0; start + 7 <= days.length; start += 1) {
        const count = daysPerExercise(days.slice(start, start + 7))
        expect(Math.max(...count.values())).toBeLessThanOrEqual(5)
      }
    })

    it('keeps a stable core to progress on', () => {
      const perWeek = weeks.map(daysPerExercise)
      const steady = [...new Set(days.flatMap(ids))].filter((id) =>
        perWeek.every((count) => (count.get(id) ?? 0) >= 1),
      )
      expect(steady.length).toBeGreaterThanOrEqual(2)
    })

    it('covers the body along the week, not only the main area', () => {
      for (const week of weeks) {
        const regions = week.flatMap((day) =>
          day.exercises.flatMap((item) => item.regions),
        )
        expect(new Set(regions).size).toBeGreaterThanOrEqual(5)
      }
      const areas = days.map(
        (day) => new Set(day.exercises.map((item) => item.regions[0])).size,
      )
      const average = areas.reduce((sum, value) => sum + value, 0) / 28
      // Cada día manda una zona; el resto lo cubren los estiramientos.
      expect(average).toBeGreaterThanOrEqual(1.4)
    })

    it('fills the time that was asked for', () => {
      for (const day of days) {
        expect(day.exercises.length).toBeGreaterThanOrEqual(3)
        expect(day.minutes).toBeGreaterThanOrEqual(options.minutes * 0.75)
        expect(day.minutes).toBeLessThanOrEqual(options.minutes * 1.25)
      }
    })

    it('spaces impact and limits eccentric work', () => {
      const impact = days.map((day) =>
        day.exercises.filter((item) => item.impact === 'moderate'),
      )
      impact.forEach((items, index) => {
        expect(items.length).toBeLessThanOrEqual(1)
        if (items.length > 0) expect(impact[index + 1] ?? []).toEqual([])
      })
      for (const day of days) {
        const eccentric = day.exercises.filter((item) =>
          item.methods.includes('eccentric'),
        )
        expect(eccentric.length).toBeLessThanOrEqual(2)
      }
    })
  },
)

function recommend(
  over: {
    profile?: Partial<UserProfile>
    checkIn?: Partial<DailyCheckIn>
    recentSessions?: SessionLog[]
    focusTheme?: ThemeId
    now?: Date
  } = {},
) {
  const now = over.now ?? NOW
  const profile: UserProfile = {
    id: 'u1',
    sports: ['running'],
    sportProfiles: [sport('running')],
    weeklySessions: {},
    trainingDays: [],
    doubleDays: [],
    goals: ['ankle-dorsiflexion'],
    equipment: ['none', 'wall', 'band', 'box', 'dumbbell'],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    ...over.profile,
  }
  return generateRecommendation(
    {
      checkIn: {
        ...baselineCheckIn({
          id: 'c1',
          createdAt: now.toISOString(),
          availableMinutes: 20,
        }),
        ...over.checkIn,
      },
      profile,
      recentSessions: over.recentSessions,
      focusTheme: over.focusTheme,
      now,
    },
    catalog,
  )
}

function routineIds(routine: GeneratedRoutine | undefined): string[] {
  return (routine?.items ?? []).flatMap((item) =>
    item.kind === 'exercise' ? [item.exerciseId] : [],
  )
}

describe('variety without breaking the rules', () => {
  it('changes the accessories with the date even if yesterday was skipped', () => {
    const days = simulateMonth({
      minutes: 10,
      goals: ['general-mobility'],
      equipment: ['none', 'wall'],
      trains: false,
    }).slice(0, 7)
    expect(new Set(days.map((day) => ids(day).join())).size).toBeGreaterThan(2)
  })

  it('gives the same answer all day long', () => {
    const morning = recommend({ now: new Date(2026, 9, 9, 13) })
    const afternoon = recommend({ now: new Date(2026, 9, 9, 19) })
    expect(routineIds(afternoon.primary)).toEqual(routineIds(morning.primary))
  })

  it('does not count skipped exercises as done', () => {
    const [first] = routineIds(recommend().primary)
    const prescription = byId.get(first ?? '')?.defaultPrescription
    if (!first || !prescription) throw new Error('Sin propuesta')
    const session: SessionLog = {
      id: 's1',
      startedAt: new Date(2026, 9, 8, 17).toISOString(),
      plannedItems: [],
      completedItems: [
        { exerciseId: first, prescription, completedSets: 0, skipped: true },
      ],
    }
    const trace = recommend({ recentSessions: [session] }).trace?.find(
      (entry) => entry.exerciseId === first,
    )
    expect(trace?.contributions.map((item) => item.signal)).not.toContain(
      'rotation',
    )
  })

  it('keeps advanced technique away from beginners', () => {
    const result = recommend({
      profile: { sportProfiles: [sport('running', 'beginner')] },
    })
    const blocked = result.trace?.filter((entry) =>
      entry.exclusionReasons.includes('recommendation.exclusion.level'),
    )
    expect(blocked?.map((entry) => entry.exerciseId)).toContain(
      'nordic-hamstring-curl-assisted',
    )
    for (const routine of [result.primary, ...result.alternatives]) {
      for (const id of routineIds(routine)) {
        expect(byId.get(id)?.complexity ?? 1).toBeLessThanOrEqual(
          policy.maxComplexityByLevel.beginner,
        )
      }
    }
  })

  it('offers no impact when tired, at night or to recover', () => {
    const cases = [
      recommend({ checkIn: { energy: 1 } }),
      recommend({ now: new Date(2026, 9, 9, 22) }),
      recommend({ profile: { goals: ['recovery'] } }),
    ]
    for (const result of cases) {
      for (const routine of [result.primary, ...result.alternatives]) {
        for (const id of routineIds(routine)) {
          expect(byId.get(id)?.impact, id).not.toBe('moderate')
        }
      }
    }
  })

  it('does not propose gestures of a sport the user does not play', () => {
    const result = recommend()
    const trace = result.trace?.find(
      (entry) => entry.exerciseId === 'practice-swing-progression',
    )
    expect(trace?.exclusionReasons).toContain('recommendation.exclusion.sport')
  })

  it('reduces the volume by the amber factor, not by half', () => {
    const volume = (result: ReturnType<typeof recommend>) =>
      new Map(
        (result.primary?.items ?? []).flatMap((item) =>
          item.kind === 'exercise' && item.prescription.mode !== 'breaths'
            ? [
                [
                  item.exerciseId,
                  item.prescription.sets * item.prescription.value,
                ] as const,
              ]
            : [],
        ),
      )
    const amber = volume(recommend({ checkIn: { pain: 4 } }))
    expect(amber.size).toBeGreaterThan(0)
    for (const [id, value] of amber) {
      const base = byId.get(id)?.defaultPrescription
      if (!base) throw new Error(id)
      const share = value / (base.sets * base.value)
      expect(share, id).toBeLessThanOrEqual(0.75)
      expect(share, id).toBeGreaterThanOrEqual(0.45)
    }
  })

  it('obeys the focus chosen by hand over the sport of the day', () => {
    const result = recommend({
      profile: { goals: ['ankle-dorsiflexion', 'general-mobility'] },
      checkIn: { nextActivity: { kind: 'running', startsInMinutes: 240 } },
      focusTheme: 'shoulders',
    })
    expect(result.primary?.titleKey).toBe('recommendation.theme.shoulders')
    const regions = routineIds(result.primary).map(
      (id) => byId.get(id)?.regions[0],
    )
    expect(regions).toContain('shoulder-scapula')
  })

  it('rests a library routine before proposing it again', () => {
    const input = {
      checkIn: {
        nextActivity: { kind: 'running' as const, startsInMinutes: 60 },
        availableMinutes: 10,
      },
    }
    const first = recommend(input)
    expect(first.primary?.templateId).toBe('pre-running')
    const again = recommend({
      ...input,
      recentSessions: [
        {
          id: 's1',
          templateId: 'pre-running',
          startedAt: new Date(2026, 9, 7, 17).toISOString(),
          plannedItems: [],
          completedItems: [],
        },
      ],
    })
    expect(again.primary).toBeDefined()
    expect(again.primary?.templateId).not.toBe('pre-running')
  })

  it('lowers the dose of a library routine when caution is needed', () => {
    const base = {
      nextActivity: {
        kind: 'strength-training' as const,
        startsInMinutes: 240,
      },
    }
    const profile = {
      sports: ['strength-training' as const],
      sportProfiles: [sport('strength-training')],
      equipment: ['none' as const, 'wall' as const],
      preferredSessionMinutes: 13,
      goals: ['end-range-strength' as const],
    }
    const calm = recommend({ profile, checkIn: base })
    const tired = recommend({ profile, checkIn: { ...base, energy: 1 } })
    expect(tired.primary?.estimatedMinutes ?? 99).toBeLessThan(
      (calm.primary?.estimatedMinutes ?? 0) * 0.85,
    )
  })

  it('shows how long the session really is', () => {
    const result = recommend({ checkIn: { energy: 1 } })
    const duration = result.reasons.find(
      (reason) => reason.key === 'recommendation.reason.duration',
    )
    expect(duration?.params?.minutes).toBe(result.primary?.estimatedMinutes)
  })
})
