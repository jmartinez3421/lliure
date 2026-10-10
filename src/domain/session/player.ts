import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Prescription } from '../exercise/types'
import type { RoutineItem } from '../routine/types'

export type PlayerSide = 'left' | 'right'

export type PlayerPlan = {
  sessionId: string
  templateId?: string
  titleKey?: string
  /** Descanso entre series (segundos). */
  restSeconds?: number
  items: RoutineItem[]
}

/** Paso atómico del reproductor: un item, partido por lado si procede. */
export type PlayerStep = {
  itemIndex: number
  side?: PlayerSide
  durationMs: number
  /** Paso de descanso entre series. */
  isRest?: boolean
}

export type PlayerState =
  | { status: 'idle' }
  | {
      status: 'running'
      sessionId: string
      stepIndex: number
      stepStartedAtMs: number
    }
  | {
      status: 'paused'
      sessionId: string
      stepIndex: number
      remainingMs: number
    }
  | { status: 'completed'; sessionId: string }
  | { status: 'abandoned'; sessionId: string; reason?: string }

/** Snapshot serializable para persistir y restaurar tras cerrar. */
export type PersistedPlayer = {
  plan: PlayerPlan
  status: 'running' | 'paused'
  stepIndex: number
  remainingMs: number
  savedAtMs: number
}

export function prescriptionDurationMs(seconds: number): number {
  return Math.max(0, Math.round(seconds * 1000))
}

export function buildSteps(
  items: RoutineItem[],
  restSeconds = 0,
): PlayerStep[] {
  const steps: PlayerStep[] = []
  const restMs = Math.max(0, Math.round(restSeconds * 1000))
  items.forEach((item, itemIndex) => {
    const prescription = item.prescription
    if (!prescription) {
      steps.push({ itemIndex, durationMs: 0 })
      return
    }
    // Un paso por serie y lado: así el contador dura exactamente los segundos
    // prescritos (sin sumar el descanso al tiempo de trabajo).
    const perSetMs = singleStepDurationMs(prescription)
    const sets = Math.max(1, prescription.sets)
    const sides: (PlayerSide | undefined)[] = prescription.perSide
      ? ['left', 'right']
      : [undefined]
    for (let set = 0; set < sets; set += 1) {
      for (const side of sides) {
        steps.push({ itemIndex, side, durationMs: perSetMs })
      }
      // Descanso entre series (no después de la última).
      if (restMs > 0 && set < sets - 1) {
        steps.push({ itemIndex, durationMs: restMs, isRest: true })
      }
    }
    // Descanso entre ejercicios (no después del último).
    if (restMs > 0 && itemIndex < items.length - 1) {
      steps.push({ itemIndex, durationMs: restMs, isRest: true })
    }
  })
  return steps
}

/** Duración de trabajo de una sola serie, sin contar el descanso. */
export function singleStepDurationMs(prescription: Prescription): number {
  return prescriptionDurationMs(
    estimatePrescriptionSeconds({
      ...prescription,
      sets: 1,
      perSide: false,
      restSeconds: 0,
    }),
  )
}

export function sessionIdOf(state: PlayerState): string | undefined {
  return 'sessionId' in state ? state.sessionId : undefined
}

export function remainingMs(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): number {
  if (state.status === 'running') {
    const step = steps[state.stepIndex]
    if (!step) return 0
    if (step.durationMs <= 0) return 0
    return Math.max(0, step.durationMs - (nowMs - state.stepStartedAtMs))
  }
  if (state.status === 'paused') return state.remainingMs
  return 0
}

export function begin(plan: { sessionId: string }, nowMs: number): PlayerState {
  return {
    status: 'running',
    sessionId: plan.sessionId,
    stepIndex: 0,
    stepStartedAtMs: nowMs,
  }
}

export function pause(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  if (state.status !== 'running') return state
  return {
    status: 'paused',
    sessionId: state.sessionId,
    stepIndex: state.stepIndex,
    remainingMs: remainingMs(state, steps, nowMs),
  }
}

export function resume(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  if (state.status !== 'paused') return state
  const step = steps[state.stepIndex]
  const duration = step?.durationMs ?? 0
  return {
    status: 'running',
    sessionId: state.sessionId,
    stepIndex: state.stepIndex,
    stepStartedAtMs: nowMs - Math.max(0, duration - state.remainingMs),
  }
}

/** Avanza el índice de paso; si se supera el último, completa la sesión. */
export function advance(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  if (state.status !== 'running' && state.status !== 'paused') return state
  const sessionId = state.sessionId
  const nextIndex = state.stepIndex + 1
  if (nextIndex >= steps.length) {
    return { status: 'completed', sessionId }
  }
  return {
    status: 'running',
    sessionId,
    stepIndex: nextIndex,
    stepStartedAtMs: nowMs,
  }
}

export function abandon(state: PlayerState, reason?: string): PlayerState {
  const sessionId = sessionIdOf(state)
  if (!sessionId) return { status: 'idle' }
  return { status: 'abandoned', sessionId, reason }
}

export function currentStep(
  state: PlayerState,
  steps: PlayerStep[],
): PlayerStep | undefined {
  if (state.status === 'running' || state.status === 'paused') {
    return steps[state.stepIndex]
  }
  return undefined
}

export function progress(
  state: PlayerState,
  steps: PlayerStep[],
): { index: number; total: number } {
  const index =
    state.status === 'running' || state.status === 'paused'
      ? state.stepIndex + 1
      : 0
  return { index, total: steps.length }
}

/**
 * Reconstruye el estado desde un snapshot persistido, ajustando el tiempo
 * transcurrido (background o cierre). Si el paso ya venció mientras estaba en
 * segundo plano, lo deja a 0 para que el bucle del reproductor avance.
 */
export function restore(
  persisted: PersistedPlayer,
  steps: PlayerStep[],
  nowMs: number,
  nowEpochMs: number,
): PlayerState {
  const elapsed = Math.max(0, nowEpochMs - persisted.savedAtMs)
  const remaining = Math.max(0, persisted.remainingMs - elapsed)

  if (persisted.status === 'paused') {
    return {
      status: 'paused',
      sessionId: persisted.plan.sessionId,
      stepIndex: persisted.stepIndex,
      remainingMs: remaining,
    }
  }

  const step = steps[persisted.stepIndex]
  const duration = step?.durationMs ?? 0
  return {
    status: 'running',
    sessionId: persisted.plan.sessionId,
    stepIndex: persisted.stepIndex,
    stepStartedAtMs: nowMs - Math.max(0, duration - remaining),
  }
}
