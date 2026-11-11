import type { ActivityKind } from '../session/types'

export type TodaySession =
  | { kind: 'resume' }
  | { kind: 'program'; routineId: string }
  | { kind: 'recommended' }
  | { kind: 'rest' }

export type TodaySessionInput = {
  hasActiveSession: boolean
  programRoutineId?: string
  programPaused?: boolean
  activities: ActivityKind[]
  hasRecommendation: boolean
}

/**
 * Decide la sesión primaria de Hoy. La prioridad es deliberada: continuar una
 * sesión abierta, seguir el programa activo, usar la recomendación y, si no
 * hay nada, descansar. No conoce React ni persistencia.
 */
export function selectTodaySession(input: TodaySessionInput): TodaySession {
  if (input.hasActiveSession) return { kind: 'resume' }
  if (input.programRoutineId && !input.programPaused) {
    return { kind: 'program', routineId: input.programRoutineId }
  }
  if (input.hasRecommendation) return { kind: 'recommended' }
  return { kind: 'rest' }
}
