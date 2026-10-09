import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { PersistenceProvider } from '@/app/providers/PersistenceProvider'
import type { RoutineItem } from '@/domain/routine/types'
import { usePlayer } from '@/features/player/usePlayer'

const items: RoutineItem[] = [
  {
    kind: 'exercise',
    exerciseId: 'a',
    prescription: {
      mode: 'duration',
      sets: 1,
      value: 10,
      unit: 'seconds',
      perSide: true,
    },
  },
  {
    kind: 'exercise',
    exerciseId: 'b',
    prescription: {
      mode: 'duration',
      sets: 1,
      value: 20,
      unit: 'seconds',
      perSide: false,
    },
  },
]

function wrapper({ children }: { children: ReactNode }) {
  return <PersistenceProvider>{children}</PersistenceProvider>
}

describe('player controls', () => {
  it('skip and previous move one step at a time (side to side)', () => {
    const { result } = renderHook(() => usePlayer(), { wrapper })

    act(() => {
      result.current.start({ sessionId: 's1', items })
    })
    // Paso 1 = ejercicio a, lado izquierdo.
    expect(result.current.progress.index).toBe(1)
    expect(result.current.canGoPrevious).toBe(false)

    act(() => {
      result.current.skip()
    })
    // Paso 2 = mismo ejercicio, lado derecho.
    expect(result.current.progress.index).toBe(2)
    expect(result.current.canGoPrevious).toBe(true)

    act(() => {
      result.current.previous()
    })
    // Retrocede un paso (vuelve al lado izquierdo), no al ejercicio anterior.
    expect(result.current.progress.index).toBe(1)
    expect(result.current.canGoPrevious).toBe(false)

    act(() => {
      result.current.previous()
    })
    // Ya en el primer paso: se mantiene.
    expect(result.current.progress.index).toBe(1)
  })
})
