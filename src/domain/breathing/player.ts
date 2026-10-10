import { remainingMs, type PlayerState } from '../session/player'
import type {
  BreathPattern,
  BreathPhase,
  BreathingPlan,
  BreathingSessionLog,
  BreathingStep,
} from './types'

const PHASES: BreathPhase[] = ['inhale', 'hold-in', 'exhale', 'hold-out']

function phaseSeconds(pattern: BreathPattern, phase: BreathPhase): number {
  switch (phase) {
    case 'inhale':
      return pattern.inhaleSeconds
    case 'hold-in':
      return pattern.holdInSeconds
    case 'exhale':
      return pattern.exhaleSeconds
    case 'hold-out':
      return pattern.holdOutSeconds
  }
}

/**
 * Construye la secuencia de fases de la respiración. Las fases de 0 s se omiten
 * (p. ej. 4-7-8-0 no genera un paso de "mantener vacío").
 */
export function buildBreathingSteps(
  pattern: BreathPattern,
  cycles: number,
): BreathingStep[] {
  const steps: BreathingStep[] = []
  const totalCycles = Math.max(1, Math.round(cycles))
  for (let cycle = 0; cycle < totalCycles; cycle += 1) {
    for (const phase of PHASES) {
      const durationMs = Math.max(
        0,
        Math.round(phaseSeconds(pattern, phase) * 1000),
      )
      if (durationMs <= 0) continue
      steps.push({ itemIndex: cycle, cycle, phase, durationMs })
    }
  }
  return steps
}

export function breathingStepsPerCycle(pattern: BreathPattern): number {
  return buildBreathingSteps(pattern, 1).length
}

export function breathingDurationMs(
  pattern: BreathPattern,
  cycles: number,
): number {
  return buildBreathingSteps(pattern, cycles).reduce(
    (total, step) => total + step.durationMs,
    0,
  )
}

/** Duración total redondeada, con un mínimo de 1 minuto para no mostrar 0. */
export function breathingDurationMinutes(
  pattern: BreathPattern,
  cycles: number,
): number {
  return Math.max(1, Math.round(breathingDurationMs(pattern, cycles) / 60_000))
}

/**
 * Tiempo realmente practicado: suma de los pasos completados más lo transcurrido
 * del paso actual. Se basa en timestamps, nunca en decrementos acumulativos. En
 * una sesión completada devuelve la duración total de la secuencia.
 */
export function elapsedBreathingMs(
  state: PlayerState,
  steps: BreathingStep[],
  nowMs: number,
): number {
  if (state.status === 'completed') {
    return steps.reduce((total, step) => total + step.durationMs, 0)
  }
  if (state.status !== 'running' && state.status !== 'paused') return 0
  let total = 0
  for (let index = 0; index < state.stepIndex; index += 1) {
    total += steps[index]?.durationMs ?? 0
  }
  const step = steps[state.stepIndex]
  if (step) {
    total += Math.max(0, step.durationMs - remainingMs(state, steps, nowMs))
  }
  return total
}

/** Umbral por debajo del cual no merece la pena guardar una sesión. */
const MIN_LOG_MS = 3_000

/**
 * Convierte una práctica en un registro persistible. Completa o parcial: los
 * ciclos completados se derivan de los pasos terminados.
 */
export function breathingLogFromRun(params: {
  plan: BreathingPlan
  stepIndex: number
  elapsedMs: number
  completed: boolean
  startedAt: string
  nowIso: string
}): BreathingSessionLog | undefined {
  const { plan, stepIndex, elapsedMs, completed } = params
  if (elapsedMs < MIN_LOG_MS) return undefined
  const perCycle = breathingStepsPerCycle(plan.pattern)
  const completedSteps = completed ? plan.cycles * perCycle : stepIndex
  const cyclesCompleted =
    perCycle > 0 ? Math.floor(completedSteps / perCycle) : 0
  return {
    id: plan.sessionId,
    mode: plan.mode,
    custom: plan.custom,
    presetId: plan.presetId,
    presetNameKey: plan.presetNameKey,
    presetName: plan.presetName,
    startedAt: params.startedAt,
    completedAt: completed ? params.nowIso : undefined,
    minutes: Math.max(1, Math.round(elapsedMs / 60_000)),
    cyclesCompleted: Math.min(plan.cycles, cyclesCompleted),
    cyclesPlanned: plan.cycles,
    completed,
  }
}
