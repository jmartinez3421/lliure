import type {
  PersistedWellness,
  WellnessConfig,
  WellnessSessionLog,
} from './types'

/** Reloj de una práctica: tiempo acumulado más el tramo en marcha. */
export type WellnessRun =
  | { status: 'running'; baseMs: number; sinceMs: number }
  | { status: 'paused' | 'finished'; baseMs: number }

export function start(nowMs: number): WellnessRun {
  return { status: 'running', baseMs: 0, sinceMs: nowMs }
}

export function elapsedAt(run: WellnessRun, nowMs: number): number {
  return run.status === 'running'
    ? run.baseMs + Math.max(0, nowMs - run.sinceMs)
    : run.baseMs
}

export function pause(run: WellnessRun, nowMs: number): WellnessRun {
  return run.status === 'running'
    ? { status: 'paused', baseMs: elapsedAt(run, nowMs) }
    : run
}

export function resume(run: WellnessRun, nowMs: number): WellnessRun {
  return run.status === 'paused'
    ? { status: 'running', baseMs: run.baseMs, sinceMs: nowMs }
    : run
}

export function finish(run: WellnessRun, nowMs: number): WellnessRun {
  return { status: 'finished', baseMs: elapsedAt(run, nowMs) }
}

/** Tras un cierre se vuelve en pausa: nadie medita con la app cerrada. */
export function restore(snapshot: PersistedWellness): WellnessRun {
  return { status: 'paused', baseMs: Math.max(0, snapshot.elapsedMs) }
}

/** Por debajo de esto, abandonar no deja registro. */
const MIN_LOG_MS = 30_000

export function wellnessLogFromRun(input: {
  config: WellnessConfig
  startedAt: string
  now: string
  elapsedMs: number
  completed: boolean
}): WellnessSessionLog | undefined {
  const { config, elapsedMs, completed } = input
  if (!completed && elapsedMs < MIN_LOG_MS) return undefined
  return {
    id: config.sessionId,
    kind: config.kind,
    slug: config.slug,
    startedAt: input.startedAt,
    completedAt: completed ? input.now : undefined,
    minutes: Math.max(1, Math.round(elapsedMs / 60_000)),
    completed,
  }
}
