import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Prescription } from '../exercise/types'
import type { RoutineItem } from '../routine/types'
import type { SubstitutionRecord } from './types'

export type PlayerSide = 'left' | 'right'

/** Preferencia de descanso: ajuste del usuario o prescripción del contenido. */
export type RestMode = 'user' | 'routine'

export type PlayerPlan = {
  sessionId: string
  templateId?: string
  titleKey?: string
  /** Descanso entre series (segundos). */
  restSeconds?: number
  /** `user` respeta el ajuste global; `routine` usa el descanso prescrito. */
  restMode?: RestMode
  items: RoutineItem[]
}

/** Paso atómico del reproductor: un item, partido por lado si procede. */
export type PlayerStep = {
  itemIndex: number
  side?: PlayerSide
  /** Serie a la que pertenece el paso (ausente en descansos). */
  setIndex?: number
  durationMs: number
  /** Paso de descanso entre series. */
  isRest?: boolean
}

/** Resultado de un paso: se completó su tiempo o se saltó antes. */
export type StepOutcome = 'completed' | 'skipped'

/** Registro de ejecución de un paso (Fase 1). */
export type StepRecord = {
  /** Índice del paso sobre `steps`. */
  stepIndex: number
  outcome: StepOutcome
  /** Tiempo realmente transcurrido en el paso (ms). */
  elapsedMs: number
}

export type PlayerState =
  | { status: 'idle' }
  | {
      status: 'running'
      sessionId: string
      stepIndex: number
      stepStartedAtMs: number
      records: StepRecord[]
    }
  | {
      status: 'paused'
      sessionId: string
      stepIndex: number
      remainingMs: number
      records: StepRecord[]
    }
  | { status: 'completed'; sessionId: string; records: StepRecord[] }
  | {
      status: 'abandoned'
      sessionId: string
      reason?: string
      records: StepRecord[]
    }

/** Snapshot serializable para persistir y restaurar tras cerrar. */
export type PersistedPlayer = {
  plan: PlayerPlan
  status: 'running' | 'paused'
  stepIndex: number
  remainingMs: number
  savedAtMs: number
  /** Ejecución acumulada (Fase 1). Opcional por compatibilidad. */
  records?: StepRecord[]
  /** Sustituciones realizadas (Fase 1). Opcional por compatibilidad. */
  substitutions?: SubstitutionRecord[]
  /** ISO de inicio de la sesión (Fase 1). Opcional por compatibilidad. */
  startedAt?: string
}

export function prescriptionDurationMs(seconds: number): number {
  return Math.max(0, Math.round(seconds * 1000))
}

/**
 * Resuelve el descanso de un item. Por defecto manda el ajuste del usuario
 * (`user`); el modo `routine` usa el descanso prescrito por el contenido y cae
 * al ajuste global cuando el item no lo declara.
 */
export function resolveRestSeconds(
  item: RoutineItem,
  defaultRestSeconds: number,
  mode: RestMode = 'user',
): number {
  if (mode === 'routine') {
    const prescribed = item.prescription?.restSeconds
    if (typeof prescribed === 'number') return Math.max(0, prescribed)
  }
  return Math.max(0, defaultRestSeconds)
}

export function buildSteps(
  items: RoutineItem[],
  restSeconds = 0,
  restMode: RestMode = 'user',
): PlayerStep[] {
  const steps: PlayerStep[] = []
  items.forEach((item, itemIndex) => {
    const prescription = item.prescription
    if (!prescription) {
      steps.push({ itemIndex, durationMs: 0 })
      return
    }
    const restMs = Math.max(
      0,
      Math.round(resolveRestSeconds(item, restSeconds, restMode) * 1000),
    )
    // Un paso por serie y lado: así el contador dura exactamente los segundos
    // prescritos (sin sumar el descanso al tiempo de trabajo).
    const perSetMs = singleStepDurationMs(prescription)
    const sets = Math.max(1, prescription.sets)
    const sides: (PlayerSide | undefined)[] = prescription.perSide
      ? ['left', 'right']
      : [undefined]
    for (let set = 0; set < sets; set += 1) {
      for (const side of sides) {
        steps.push({ itemIndex, side, setIndex: set, durationMs: perSetMs })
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

/** Registros de ejecución acumulados (vacío en `idle`). */
export function recordsOf(state: PlayerState): StepRecord[] {
  return state.status === 'idle' ? [] : state.records
}

function stepIndexOf(state: PlayerState): number | undefined {
  return state.status === 'running' || state.status === 'paused'
    ? state.stepIndex
    : undefined
}

/** Tiempo transcurrido en el paso actual (ms), acotado a su duración. */
function elapsedInStep(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): number {
  const index = stepIndexOf(state)
  if (index === undefined) return 0
  const step = steps[index]
  if (!step || step.durationMs <= 0) return 0
  if (state.status === 'running') {
    return Math.max(0, Math.min(step.durationMs, nowMs - state.stepStartedAtMs))
  }
  if (state.status === 'paused') {
    return Math.max(0, step.durationMs - state.remainingMs)
  }
  return 0
}

/** Construye el registro del paso actual antes de abandonarlo. */
function leaveRecord(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
  outcome: StepOutcome,
): StepRecord | undefined {
  const index = stepIndexOf(state)
  if (index === undefined) return undefined
  if (!steps[index]) return undefined
  return {
    stepIndex: index,
    outcome,
    elapsedMs: elapsedInStep(state, steps, nowMs),
  }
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
    records: [],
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
    records: state.records,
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
    records: state.records,
  }
}

/**
 * Avanza al siguiente paso marcando el actual como **completado**. Si se supera
 * el último paso, la sesión pasa a `completed`.
 */
export function advance(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  return move(state, steps, nowMs, 'completed', false)
}

/**
 * Salta el paso actual marcándolo como **saltado** y avanza. Si era el último,
 * la sesión pasa a `completed`.
 */
export function skip(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  return move(state, steps, nowMs, 'skipped', false)
}

/**
 * Termina antes: registra el paso actual como saltado y cierra la sesión como
 * `completed` (los items parciales quedan reflejados en el registro).
 */
export function complete(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  return move(state, steps, nowMs, 'skipped', true)
}

function move(
  state: PlayerState,
  steps: PlayerStep[],
  nowMs: number,
  outcome: StepOutcome,
  forceEnd: boolean,
): PlayerState {
  if (state.status !== 'running' && state.status !== 'paused') return state
  const record = leaveRecord(state, steps, nowMs, outcome)
  const records = record ? [...state.records, record] : state.records
  const nextIndex = state.stepIndex + 1
  if (forceEnd || nextIndex >= steps.length) {
    return { status: 'completed', sessionId: state.sessionId, records }
  }
  return {
    status: 'running',
    sessionId: state.sessionId,
    stepIndex: nextIndex,
    stepStartedAtMs: nowMs,
    records,
  }
}

/**
 * Retrocede un paso para rehacerlo: descarta el registro del paso al que se
 * vuelve (y cualquiera posterior) para no contarlo dos veces.
 */
export function previous(
  state: PlayerState,
  _steps: PlayerStep[],
  nowMs: number,
): PlayerState {
  if (state.status !== 'running' && state.status !== 'paused') return state
  if (state.stepIndex <= 0) return state
  const target = state.stepIndex - 1
  const records = state.records.filter((record) => record.stepIndex < target)
  return {
    status: 'running',
    sessionId: state.sessionId,
    stepIndex: target,
    stepStartedAtMs: nowMs,
    records,
  }
}

export function abandon(state: PlayerState, reason?: string): PlayerState {
  const sessionId = sessionIdOf(state)
  if (!sessionId) return { status: 'idle' }
  return { status: 'abandoned', sessionId, reason, records: recordsOf(state) }
}

export function currentStep(
  state: PlayerState,
  steps: PlayerStep[],
): PlayerStep | undefined {
  const index = stepIndexOf(state)
  return index === undefined ? undefined : steps[index]
}

export function progress(
  state: PlayerState,
  steps: PlayerStep[],
): { index: number; total: number } {
  const index = stepIndexOf(state) ?? -1
  return { index: index + 1, total: steps.length }
}

/**
 * Reconstruye el estado desde un snapshot persistido, ajustando el tiempo
 * transcurrido (background o cierre). Si el paso ya venció mientras estaba en
 * segundo plano, lo deja a 0 para que el bucle del reproductor avance.
 */
export function restore(
  persisted: {
    plan: { sessionId: string }
    status: 'running' | 'paused'
    stepIndex: number
    remainingMs: number
    savedAtMs: number
    records?: StepRecord[]
  },
  steps: PlayerStep[],
  nowMs: number,
  nowEpochMs: number,
): PlayerState {
  const elapsed = Math.max(0, nowEpochMs - persisted.savedAtMs)
  const remaining = Math.max(0, persisted.remainingMs - elapsed)
  const records = persisted.records ?? []

  if (persisted.status === 'paused') {
    return {
      status: 'paused',
      sessionId: persisted.plan.sessionId,
      stepIndex: persisted.stepIndex,
      remainingMs: remaining,
      records,
    }
  }

  const step = steps[persisted.stepIndex]
  const duration = step?.durationMs ?? 0
  return {
    status: 'running',
    sessionId: persisted.plan.sessionId,
    stepIndex: persisted.stepIndex,
    stepStartedAtMs: nowMs - Math.max(0, duration - remaining),
    records,
  }
}
