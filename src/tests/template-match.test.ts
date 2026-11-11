import { describe, expect, it } from 'vitest'
import { exercises, routines } from '@/content'
import { DEFAULT_RECOMMENDATION_POLICY } from '@/domain/recommendation/policy'
import { matchRoutineTemplate } from '@/domain/recommendation/template'

const eligibleExerciseIds = new Set(exercises.map((exercise) => exercise.id))

describe('template matching', () => {
  it('does not use curated routines without a next activity', () => {
    expect(
      matchRoutineTemplate({
        templates: routines,
        eligibleExerciseIds,
        primaryGoal: 'hip-rotation',
        targetRegions: new Set(['hip-adductors']),
        targetMinutes: 10,
        moment: 'pre-workout',
        level: 'intermediate',
        policy: DEFAULT_RECOMMENDATION_POLICY,
        hasActivity: false,
        preferredTemplateIds: new Set(),
      }),
    ).toBeUndefined()
  })

  it('prefers the sport default plan when it fits', () => {
    const template = matchRoutineTemplate({
      templates: routines,
      eligibleExerciseIds,
      primaryGoal: 'hip-rotation',
      targetRegions: new Set(['hip-adductors', 'ankle-foot']),
      targetMinutes: 10,
      moment: 'pre-workout',
      level: 'intermediate',
      policy: DEFAULT_RECOMMENDATION_POLICY,
      hasActivity: true,
      preferredTemplateIds: new Set(['pre-striking']),
    })
    expect(template?.id).toBe('pre-striking')
  })
})
