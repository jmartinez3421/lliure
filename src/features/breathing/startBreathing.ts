import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import type { BreathingPlan } from '@/domain/breathing/types'
import { newId } from '@/lib/id'

export type BreathingPlanInput = Omit<BreathingPlan, 'sessionId'>

/** Construye el plan de respiración. Único punto para generar el id de sesión. */
export function buildBreathingPlan(input: BreathingPlanInput): BreathingPlan {
  return { ...input, sessionId: newId() }
}

/** Navega a la sesión de respiración pasando el plan por el estado de ruta. */
export function useStartBreathing() {
  const navigate = useNavigate()

  return useCallback(
    (input: BreathingPlanInput) => {
      void navigate('/breathe/session', {
        state: { plan: buildBreathingPlan(input) },
      })
    },
    [navigate],
  )
}
