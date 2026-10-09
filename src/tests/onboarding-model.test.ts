import { describe, expect, it } from 'vitest'
import type { Weekday } from '@/domain/profile/types'
import {
  buildInitialPlan,
  buildProfile,
  createDraft,
  isStepValid,
  setSportEnabled,
  weekStartOf,
} from '@/features/onboarding/model'

describe('onboarding model', () => {
  it('requires accepting the purpose before continuing', () => {
    const draft = createDraft('es')
    expect(isStepValid(draft, 'welcome')).toBe(false)
    expect(isStepValid({ ...draft, purposeAccepted: true }, 'welcome')).toBe(
      true,
    )
  })

  it('sets a default frequency when enabling a sport', () => {
    const draft = setSportEnabled(createDraft('es'), 'crossfit', true)
    expect(draft.sports).toContain('crossfit')
    expect(draft.weeklySessions.crossfit).toBeGreaterThanOrEqual(1)
    expect(isStepValid(draft, 'sports')).toBe(true)
  })

  it('requires at least one training day', () => {
    const draft = createDraft('es')
    expect(isStepValid(draft, 'schedule')).toBe(false)
    const trainingDays: Weekday[] = ['mon']
    expect(isStepValid({ ...draft, trainingDays }, 'schedule')).toBe(true)
  })

  it('builds a deterministic initial plan', () => {
    const base = setSportEnabled(createDraft('es'), 'crossfit', true)
    const trainingDays: Weekday[] = ['mon', 'wed']
    const draft = { ...base, purposeAccepted: true, trainingDays }

    const profile = buildProfile(draft, 'p1', '2026-10-09T00:00:00.000Z')
    const plan = buildInitialPlan(profile, '2026-10-05')

    const monday = plan.days.find((day) => day.day === 'mon')
    expect(monday?.routineIds).toContain('pre-crossfit-8')
    expect(plan.weekStart).toBe('2026-10-05')
    expect(plan.days).toHaveLength(7)
  })

  it('computes the Monday of the week', () => {
    expect(weekStartOf(new Date('2026-10-09T12:00:00.000Z'))).toBe('2026-10-05')
  })
})
