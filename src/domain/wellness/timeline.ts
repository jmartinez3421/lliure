import type { BreathStep, WellnessPhase } from './types'

/** Tramo de una práctica. Una indicación se ve y se oye al empezar el suyo. */
export type WellnessSegment = {
  startMs: number
  durationMs: number
  /** Id de la indicación; el texto vive en el contenido. */
  cue?: string
  phase?: WellnessPhase
  cycle?: number
  bell?: boolean
}

export type WellnessTimeline = {
  totalMs: number
  segments: WellnessSegment[]
  endBell: boolean
}

export type MeditationBlock = {
  readonly cue: string
  readonly weight: number
  readonly minSeconds: number
  /** Recordatorios breves para silencios largos. */
  readonly anchors?: readonly string[]
}

export type TimedCue = { readonly id: string; readonly seconds: number }

export type MeditationSpec = {
  readonly intro: readonly TimedCue[]
  readonly core: readonly MeditationBlock[]
  readonly outro: readonly TimedCue[]
}

/** Silencio a partir del cual conviene una voz que acompañe. */
const LONG_SILENCE = 55
/** Lo que ocupa una indicación antes de volver al silencio. */
const CUE_SECONDS = 12

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0)

/**
 * Reparte segundos enteros por peso sin bajar de los mínimos. Los bloques que
 * no llegan se fijan en su mínimo y el resto se reparte lo que queda.
 */
function shareOut(core: readonly MeditationBlock[], seconds: number): number[] {
  const fixed = new Set<number>()
  const shares = core.map((block) => block.minSeconds)
  for (;;) {
    const free = core.map((_, index) => index).filter((i) => !fixed.has(i))
    const room = seconds - sum([...fixed].map((i) => core[i]!.minSeconds))
    const weight = sum(free.map((i) => core[i]!.weight))
    for (const i of free) shares[i] = (room * core[i]!.weight) / weight
    const short = free.filter((i) => shares[i]! < core[i]!.minSeconds)
    if (short.length === 0) break
    for (const i of short) {
      fixed.add(i)
      shares[i] = core[i]!.minSeconds
    }
    if (fixed.size === core.length) break
  }
  // Redondeo acumulado: la suma siempre es exacta.
  let real = 0
  let used = 0
  return shares.map((share) => {
    real += share
    const whole = Math.round(real) - used
    used += whole
    return whole
  })
}

/** Segundos mínimos en los que cabe una meditación. */
export function minimumSeconds(spec: MeditationSpec): number {
  return (
    sum(spec.intro.map((cue) => cue.seconds)) +
    sum(spec.core.map((block) => block.minSeconds)) +
    sum(spec.outro.map((cue) => cue.seconds))
  )
}

/** Adapta una meditación a la duración elegida estirando los silencios. */
export function buildMeditationTimeline(
  spec: MeditationSpec,
  targetSeconds: number,
): WellnessTimeline {
  if (targetSeconds < minimumSeconds(spec)) {
    throw new Error(`La meditación no cabe en ${targetSeconds} s`)
  }
  const segments: WellnessSegment[] = []
  let cursor = 0
  const push = (seconds: number, extra: Partial<WellnessSegment>) => {
    if (seconds <= 0) return
    const durationMs = Math.round(seconds * 1000)
    segments.push({ startMs: cursor, durationMs, ...extra })
    cursor += durationMs
  }

  spec.intro.forEach((cue, index) => {
    push(cue.seconds, { cue: cue.id, bell: index === 0 || undefined })
  })

  const fixed = sum([...spec.intro, ...spec.outro].map((cue) => cue.seconds))
  const shares = shareOut(spec.core, targetSeconds - fixed)
  spec.core.forEach((block, index) => {
    const share = shares[index]!
    const { anchors = [] } = block
    const silence = share - CUE_SECONDS
    const reminders =
      anchors.length > 0 && silence > LONG_SILENCE
        ? Math.ceil(share / LONG_SILENCE) - 1
        : 0
    const step = Math.floor(share / (reminders + 1))
    push(share - step * reminders, { cue: block.cue, bell: true })
    for (let i = 0; i < reminders; i += 1) {
      push(step, { cue: anchors[i % anchors.length]! })
    }
  })

  spec.outro.forEach((cue, index) => {
    push(cue.seconds, { cue: cue.id, bell: index === 0 || undefined })
  })
  return { totalMs: cursor, segments, endBell: true }
}

/** Ciclos completos de respiración, lo más cerca posible de lo pedido. */
export function buildBreathingTimeline(
  cycle: readonly BreathStep[],
  targetSeconds: number,
): WellnessTimeline & { cycles: number } {
  const steps = cycle.filter((step) => step.seconds > 0)
  const cycleSeconds = sum(steps.map((step) => step.seconds))
  const cycles = Math.max(1, Math.round(targetSeconds / cycleSeconds))
  const segments: WellnessSegment[] = []
  let cursor = 0
  for (let index = 0; index < cycles; index += 1) {
    for (const step of steps) {
      const durationMs = Math.round(step.seconds * 1000)
      segments.push({
        startMs: cursor,
        durationMs,
        phase: step.phase,
        cycle: index,
      })
      cursor += durationMs
    }
  }
  return { totalMs: cursor, segments, endBell: true, cycles }
}

/** Silencio con campanas de intervalo opcionales. */
export function buildTimerTimeline(
  seconds: number,
  intervalMinutes?: number,
): WellnessTimeline {
  const total = Math.round(seconds * 1000)
  const step = intervalMinutes ? intervalMinutes * 60_000 : total
  const segments: WellnessSegment[] = []
  for (let startMs = 0; startMs < total; startMs += step) {
    segments.push({
      startMs,
      durationMs: Math.min(step, total - startMs),
      bell: true,
    })
  }
  return { totalMs: total, segments, endBell: true }
}

/** Índice del tramo en el que cae un instante. */
export function segmentAt(
  segments: readonly WellnessSegment[],
  elapsedMs: number,
): number {
  const next = segments.findIndex((segment) => segment.startMs > elapsedMs)
  return next === -1 ? segments.length - 1 : Math.max(0, next - 1)
}
