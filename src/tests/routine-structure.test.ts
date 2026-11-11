import { describe, expect, it } from 'vitest'
import type { Exercise } from '@/domain/exercise/types'
import type { RoutineTemplate } from '@/domain/routine/types'
import {
  groupRoutineByPhase,
  routineGoalFor,
  routineLevelFor,
  routinePhaseForItem,
} from '@/domain/routine/structure'

const exercise = {
  id: 'ankle-mob',
  phases: ['mobilise'],
} as unknown as Exercise
const byId = new Map([['ankle-mob', exercise]])

const prescription = {
  mode: 'reps' as const,
  sets: 1,
  value: 5,
  unit: 'reps' as const,
  perSide: false,
}

describe('routine structure', () => {
  it('uses the item phase first, then the exercise phase', () => {
    expect(
      routinePhaseForItem(
        { kind: 'exercise', exerciseId: 'ankle-mob', prescription },
        byId,
        'focus',
      ),
    ).toBe('mobilise')
    expect(
      routinePhaseForItem(
        {
          kind: 'exercise',
          exerciseId: 'ankle-mob',
          phase: 'main',
          prescription,
        },
        byId,
        'focus',
      ),
    ).toBe('main')
  })

  it('falls back for labels by routine kind', () => {
    const label = {
      kind: 'label' as const,
      label: { es: 'Raise' },
      prescription: {
        mode: 'duration' as const,
        sets: 1,
        value: 30,
        unit: 'seconds' as const,
        perSide: false,
      },
    }
    expect(routinePhaseForItem(label, byId, 'pre-workout')).toBe('mobilise')
    expect(routinePhaseForItem(label, byId, 'night')).toBe('cooldown')
  })

  it('groups consecutive phases and never reorders', () => {
    const groups = groupRoutineByPhase(
      [
        {
          kind: 'exercise',
          exerciseId: 'ankle-mob',
          phase: 'mobilise',
          prescription,
        },
        {
          kind: 'exercise',
          exerciseId: 'ankle-mob',
          phase: 'main',
          prescription,
        },
        {
          kind: 'exercise',
          exerciseId: 'ankle-mob',
          phase: 'mobilise',
          prescription,
        },
      ],
      byId,
      'focus',
    )
    expect(groups.map((group) => group.phase)).toEqual([
      'mobilise',
      'main',
      'mobilise',
    ])
  })

  it('infers goal and level when the template does not declare them', () => {
    const template = {
      kind: 'focus',
      regions: ['ankle-foot'],
      timing: ['dedicated'],
    } as unknown as RoutineTemplate
    expect(routineGoalFor(template)).toBe('ankle-dorsiflexion')
    expect(routineLevelFor(template)).toBe('intermediate')
    expect(routineLevelFor({ ...template, kind: 'night' })).toBe('beginner')
  })
})
