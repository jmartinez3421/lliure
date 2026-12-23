import { describe, expect, it } from 'vitest'
import {
  estimateRoutineMinutes,
  estimateRoutineSeconds,
} from '@/domain/routine/duration'
import type { RoutineItem } from '@/domain/routine/types'

const items: RoutineItem[] = [
  {
    kind: 'exercise',
    exerciseId: 'knee-to-wall',
    prescription: {
      mode: 'reps',
      sets: 2,
      value: 10,
      unit: 'reps',
      perSide: true,
      restSeconds: 15,
    },
  },
  { kind: 'label', label: { es: 'Raise' } },
]

describe('routine duration', () => {
  it('sums prescribed seconds and ignores labels without dose', () => {
    // 2 sets * (2 sides * 10 reps * 3 s + 15 s rest) = 150 s
    expect(estimateRoutineSeconds(items)).toBe(150)
    expect(estimateRoutineMinutes(items)).toBe(3)
  })

  it('never reports less than one minute', () => {
    expect(estimateRoutineMinutes([])).toBe(1)
  })
})
