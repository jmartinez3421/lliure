import { describe, expect, it } from 'vitest'
import { DEFAULT_SET_REST_SECONDS } from '@/domain/profile/types'
import {
  buildInitialPlan,
  buildProfile,
  buildSettings,
  createDraft,
  createQuickDraft,
  isQuickStepValid,
  isStepValid,
  mergeProfileEdit,
  setSportEnabled,
  weekStartOf,
} from '@/features/onboarding/model'

describe('onboarding model', () => {
  it('defaults the theme to the system setting', () => {
    expect(buildSettings(createDraft('es')).theme).toBe('system')
  })

  it('requires accepting the purpose before continuing', () => {
    const draft = createQuickDraft('es')
    expect(isQuickStepValid(draft, 'goal')).toBe(false)
    expect(isQuickStepValid({ ...draft, purposeAccepted: true }, 'goal')).toBe(
      true,
    )
  })

  it('starts the quick draft with a goal, ten minutes and optional sports', () => {
    const draft = createQuickDraft('es')
    expect(draft.goals).toEqual(['general-mobility'])
    expect(draft.preferredSessionMinutes).toBe(10)
    expect(draft.sports).toEqual([])
    expect(isQuickStepValid(draft, 'sports')).toBe(true)
  })

  it('keeps identity and completion date when editing a profile', () => {
    const existing = buildProfile(
      createQuickDraft('es'),
      'p1',
      '2026-10-09T00:00:00.000Z',
    )
    const edited = mergeProfileEdit(existing, {
      ...createDraft('es'),
      goals: ['recovery'],
    })
    expect(edited.id).toBe('p1')
    expect(edited.onboardingCompletedAt).toBe('2026-10-09T00:00:00.000Z')
    expect(edited.goals).toEqual(['recovery'])
  })

  it('removes a disabled sport from the weekly schedule', () => {
    const base = setSportEnabled(createDraft('es'), 'crossfit', true)
    const draft = setSportEnabled(
      {
        ...base,
        weeklySchedule: { ...base.weeklySchedule, mon: ['crossfit'] },
      },
      'crossfit',
      false,
    )
    expect(draft.weeklySchedule.mon).toEqual([])
  })

  it('sets a default frequency when enabling a sport', () => {
    const draft = setSportEnabled(createDraft('es'), 'crossfit', true)
    expect(draft.sports).toContain('crossfit')
    expect(draft.weeklySessions.crossfit).toBeGreaterThanOrEqual(1)
    expect(isStepValid(draft, 'sports')).toBe(true)
  })

  it('allows editing a profile without sports or schedule', () => {
    const draft = createDraft('es')
    expect(isStepValid(draft, 'sports')).toBe(true)
    expect(isStepValid(draft, 'schedule')).toBe(true)
  })

  it('builds a deterministic initial plan from the weekly schedule', () => {
    const base = setSportEnabled(createDraft('es'), 'crossfit', true)
    const weeklySchedule = {
      ...base.weeklySchedule,
      mon: ['crossfit' as const],
      wed: ['crossfit' as const],
    }
    const draft = { ...base, purposeAccepted: true, weeklySchedule }

    const profile = buildProfile(draft, 'p1', '2026-10-09T00:00:00.000Z')
    expect(profile.trainingDays).toContain('mon')

    const plan = buildInitialPlan(profile, '2026-10-05')
    const monday = plan.days.find((day) => day.day === 'mon')
    expect(monday?.activities).toContain('crossfit')
    // Las rutinas del día las calcula el planificador, no el plan semanal.
    expect(monday?.routineIds).toEqual([])
    expect(plan.weekStart).toBe('2026-10-05')
    expect(plan.days).toHaveLength(7)
  })

  it('computes the Monday of the week', () => {
    expect(weekStartOf(new Date('2026-10-09T12:00:00.000Z'))).toBe('2026-10-05')
  })

  it('defaults the set rest to 5 seconds and carries it into the profile', () => {
    const draft = createDraft('es')
    expect(draft.setRestSeconds).toBe(DEFAULT_SET_REST_SECONDS)

    const profile = buildProfile(
      { ...draft, purposeAccepted: true },
      'p1',
      '2026-10-09T00:00:00.000Z',
    )
    expect(profile.setRestSeconds).toBe(DEFAULT_SET_REST_SECONDS)

    const custom = buildProfile(
      { ...draft, setRestSeconds: 15 },
      'p1',
      '2026-10-09T00:00:00.000Z',
    )
    expect(custom.setRestSeconds).toBe(15)
  })
})
