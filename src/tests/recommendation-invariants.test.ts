import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { estimatePrescriptionSeconds } from '@/domain/exercise/prescription'
import type { Restriction, UserProfile } from '@/domain/profile/types'
import { generateRecommendation } from '@/domain/recommendation/engine'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}
const byId = new Map(
  catalog.exercises.map((exercise) => [exercise.id, exercise]),
)
// Hora local: el motor distingue mañana, tarde y noche con el reloj del usuario.
const NOW = new Date(2026, 9, 9, 11)

function profile(over: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    sports: ['crossfit'],
    weeklySessions: { crossfit: 3 },
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: [],
    goals: ['general-mobility'],
    equipment: ['none', 'wall', 'bench', 'band', 'bar'],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    ...over,
  }
}

function checkIn(over: Partial<DailyCheckIn> = {}): DailyCheckIn {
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
    ...over,
  }
}

function run(
  over: {
    profile?: Partial<UserProfile>
    checkIn?: Partial<DailyCheckIn>
    restrictions?: Restriction[]
    recentSessions?: SessionLog[]
    focusRegions?: BodyRegion[]
  } = {},
): Recommendation {
  return generateRecommendation(
    {
      checkIn: checkIn(over.checkIn),
      profile: profile(over.profile),
      restrictions: over.restrictions,
      recentSessions: over.recentSessions,
      focusRegions: over.focusRegions,
      now: NOW,
    },
    catalog,
  )
}

function exerciseIds(routine: GeneratedRoutine | undefined): string[] {
  return (routine?.items ?? [])
    .filter((item) => item.kind === 'exercise')
    .map((item) => item.exerciseId)
}

function routineSeconds(routine: GeneratedRoutine): number {
  return routine.items.reduce(
    (total, item) =>
      total +
      (item.prescription ? estimatePrescriptionSeconds(item.prescription) : 0),
    0,
  )
}

const SKIP_PRESCRIPTION = {
  mode: 'reps' as const,
  sets: 2,
  value: 8,
  unit: 'reps' as const,
  perSide: false,
}

function skippedSession(id: string, exerciseId: string): SessionLog {
  return {
    id,
    startedAt: '2026-10-08T09:00:00.000Z',
    completedAt: '2026-10-08T09:10:00.000Z',
    plannedItems: [{ exerciseId, prescription: SKIP_PRESCRIPTION }],
    completedItems: [
      {
        exerciseId,
        prescription: SKIP_PRESCRIPTION,
        completedSets: 0,
        skipped: true,
      },
    ],
  }
}

describe('recommendation invariants', () => {
  it('is deterministic for the same input and policy', () => {
    expect(run()).toEqual(run())
  })

  it('never repeats an exercise within a routine', () => {
    const result = run()
    for (const routine of [result.primary, ...result.alternatives]) {
      if (!routine) continue
      const ids = exerciseIds(routine)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('only uses available equipment', () => {
    const result = run({ profile: { equipment: ['none'] } })
    for (const routine of [result.primary, ...result.alternatives]) {
      for (const id of exerciseIds(routine)) {
        const exercise = byId.get(id)
        const required = (exercise?.equipment ?? []).filter((e) => e !== 'none')
        expect(required).toEqual([])
      }
    }
  })

  it('never uses an avoided region', () => {
    const restrictions: Restriction[] = [
      { id: 'r', region: 'thoracic-spine', reason: 'x', strategy: 'avoid' },
    ]
    const result = run({ restrictions })
    for (const routine of [result.primary, ...result.alternatives]) {
      for (const id of exerciseIds(routine)) {
        expect(byId.get(id)?.regions ?? []).not.toContain('thoracic-spine')
      }
    }
  })

  it('keeps the routine within the available time (with slack)', () => {
    const result = run({ checkIn: { availableMinutes: 12 } })
    if (!result.primary) return
    expect(routineSeconds(result.primary) / 60).toBeLessThanOrEqual(12 + 3)
  })

  it('exposes an explainable trace with contributions', () => {
    const result = run()
    expect(result.trace).toBeDefined()
    const firstId = exerciseIds(result.primary)[0]
    const entry = result.trace?.find((item) => item.exerciseId === firstId)
    expect(entry?.eligible).toBe(true)
    expect(entry?.contributions.length ?? 0).toBeGreaterThan(0)
  })

  it('marks excluded candidates with a reason', () => {
    const restrictions: Restriction[] = [
      { id: 'r', region: 'thoracic-spine', reason: 'x', strategy: 'avoid' },
    ]
    const result = run({ restrictions })
    const excluded =
      result.trace?.filter((item) =>
        item.exclusionReasons.includes('recommendation.exclusion.region'),
      ) ?? []
    expect(excluded.length).toBeGreaterThan(0)
    expect(excluded.every((item) => !item.eligible)).toBe(true)
  })

  it('penalises repeatedly skipped exercises (tolerance)', () => {
    const result = run({
      recentSessions: [
        skippedSession('h1', 'cat-camel'),
        skippedSession('h2', 'cat-camel'),
      ],
    })
    const entry = result.trace?.find((item) => item.exerciseId === 'cat-camel')
    expect(
      entry?.contributions.some(
        (contribution) =>
          contribution.signal === 'tolerance' && contribution.delta < 0,
      ),
    ).toBe(true)
  })

  it('does not select documented duplicates or their canonical twice', () => {
    const result = run()
    const ids = exerciseIds(result.primary)
    expect(ids).not.toContain('cat-cow')
  })

  it('moderates the focus regions of a long-term plan and explains it', () => {
    const result = run({ focusRegions: ['thoracic-spine'] })
    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.programFocus',
    )
    const entry = result.trace?.find((item) => item.exerciseId === 'cat-camel')
    expect(
      entry?.contributions.some(
        (contribution) =>
          contribution.signal === 'complement' && contribution.delta < 0,
      ),
    ).toBe(true)
  })

  it('complements the focus without excluding the whole body', () => {
    const focused = run({ focusRegions: ['thoracic-spine'] })
    // La rutina sigue existiendo y usa varias regiones, no solo «no-foco».
    expect(exerciseIds(focused.primary).length).toBeGreaterThan(0)
  })

  it('excludes ballistic work over a painful area (knee)', () => {
    const result = run({ checkIn: { painRegions: ['knee'] } })
    const ballisticActions = [
      'jump',
      'landing',
      'change-of-direction',
      'sprint',
      'kick',
      'strike',
      'throw',
      'swing',
    ]
    function isBallistic(id: string): boolean {
      const exercise = byId.get(id)
      if (!exercise) return false
      return (
        exercise.impact === 'moderate' ||
        exercise.impact === 'high' ||
        exercise.movements.includes('jump') ||
        (exercise.actions ?? []).some((action) =>
          ballisticActions.includes(action),
        )
      )
    }

    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.painFilter',
    )
    // La rutina sigue existiendo (se filtra el impacto, no la zona).
    expect(exerciseIds(result.primary).length).toBeGreaterThan(0)
    // Ningún ejercicio balístico sobre la rodilla entra en las opciones.
    const chosen = [
      ...exerciseIds(result.primary),
      ...(result.alternatives ?? []).flatMap((alternative) =>
        exerciseIds(alternative),
      ),
    ]
    for (const id of chosen) {
      const exercise = byId.get(id)
      if (exercise?.regions.includes('knee') && isBallistic(id)) {
        throw new Error(`balístico sobre rodilla: ${id}`)
      }
    }
    // Un salto sobre la rodilla queda excluido con su motivo.
    const trace = result.trace?.find(
      (item) => item.exerciseId === 'snap-down-to-stick',
    )
    expect(trace?.eligible).toBe(false)
    expect(trace?.exclusionReasons).toContain(
      'recommendation.exclusion.painImpact',
    )
  })

  it('prioritises mobility when general stiffness is high', () => {
    const result = run({ checkIn: { stiffness: 6 } })
    expect(result.reasons.map((reason) => reason.key)).toContain(
      'recommendation.reason.stiffness',
    )
    const entry = result.trace?.find((item) => item.exerciseId === 'cat-camel')
    expect(
      entry?.contributions.some(
        (contribution) =>
          contribution.signal === 'stiffness' && contribution.delta > 0,
      ),
    ).toBe(true)
  })
})

describe('recommendation golden cases', () => {
  const golden: Record<
    string,
    { profile?: Partial<UserProfile>; checkIn?: Partial<DailyCheckIn> }
  > = {
    'crossfit-neutral': {},
    'kickboxing-imminent': {
      profile: { sports: ['kickboxing'], weeklySessions: { kickboxing: 3 } },
      checkIn: { nextActivity: { kind: 'kickboxing', startsInMinutes: 60 } },
    },
    'hiking-doms-calf': {
      profile: { sports: ['hiking'], weeklySessions: { hiking: 2 } },
      checkIn: { domsRegions: ['ankle-foot'] },
    },
  }

  const expected: Record<
    string,
    { status: string; primary: string[]; reasons: string[] }
  > = {
    'crossfit-neutral': {
      status: 'ready',
      // Política v5 (ADR 0053): cadera de protagonista y espalda de segunda;
      // mover, estirar de pie al suelo, usar el rango y respirar.
      primary: [
        'deep-squat-pry',
        'hip-cars',
        'cat-camel',
        'assisted-deep-squat-hold',
        'half-kneeling-hip-flexor-glute-squeeze',
        'frog-stretch',
        'pigeon-stretch',
        'bench-thoracic-extension',
        'knees-to-chest-stretch',
        'supine-twist-hold',
        'cossack-squat',
        'side-lying-breathing',
      ],
      reasons: [
        'recommendation.reason.green',
        'recommendation.reason.duration',
      ],
    },
    'kickboxing-imminent': {
      status: 'ready',
      // Rutina de la biblioteca «Pre-striking», la más específica del deporte.
      primary: [
        'hip-cars',
        'adductor-rock-back',
        'half-kneeling-thoracic-rotation',
        'cervical-rotation',
        'scapular-push-up',
        'shadow-swing-progression',
        'shadow-kick-progression',
      ],
      reasons: [
        'recommendation.reason.imminentActivity',
        'recommendation.reason.green',
        'recommendation.reason.sportToday',
        'recommendation.reason.duration',
      ],
    },
    'hiking-doms-calf': {
      status: 'ready',
      // Las agujetas del gemelo no quitan estirar; siguen sin entrar cargas.
      primary: [
        'deep-squat-pry',
        'straight-knee-calf-mobilization',
        'hip-cars',
        'gastrocnemius-stretch',
        'half-kneeling-hip-flexor-glute-squeeze',
        'frog-stretch',
        'pigeon-stretch',
        'half-split-stretch',
        'knees-to-chest-stretch',
        'cossack-squat',
        'side-lying-breathing',
      ],
      reasons: [
        'recommendation.reason.green',
        'recommendation.reason.duration',
      ],
    },
  }

  for (const [name, scenario] of Object.entries(golden)) {
    it(`matches the versioned golden for ${name}`, () => {
      const result = run(scenario)
      expect({
        status: result.status,
        primary: exerciseIds(result.primary),
        reasons: result.reasons.map((reason) => reason.key),
      }).toEqual(expected[name])
    })
  }
})
