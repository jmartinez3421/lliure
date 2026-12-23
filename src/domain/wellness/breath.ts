import type { BreathPattern } from '../breathing/types'
import { segmentAt, type WellnessSegment } from './timeline'
import type { BreathStep, WellnessPhase } from './types'

/** Aire al empezar y al acabar cada fase. */
const AIR: Record<WellnessPhase, readonly [from: number, to: number]> = {
  inhale: [0, 1],
  'inhale-top': [0.8, 1],
  'hold-in': [1, 1],
  exhale: [1, 0],
  'hold-out': [0, 0],
}

/** Aire en el pecho (0..1) en un instante de la práctica. */
export function breathAt(
  segments: readonly WellnessSegment[],
  elapsedMs: number,
): number {
  const index = segmentAt(segments, elapsedMs)
  const segment = segments[index]
  if (!segment?.phase) return 0
  const [from, full] = AIR[segment.phase]
  // Si después viene el segundo sorbo, la primera inhalación no llena del todo.
  const to =
    segment.phase === 'inhale' && segments[index + 1]?.phase === 'inhale-top'
      ? AIR['inhale-top'][0]
      : full
  const t = Math.min(
    1,
    Math.max(0, (elapsedMs - segment.startMs) / segment.durationMs),
  )
  return from + (to - from) * t
}

export function patternCycle(pattern: BreathPattern): BreathStep[] {
  return [
    { phase: 'inhale', seconds: pattern.inhaleSeconds },
    { phase: 'hold-in', seconds: pattern.holdInSeconds },
    { phase: 'exhale', seconds: pattern.exhaleSeconds },
    { phase: 'hold-out', seconds: pattern.holdOutSeconds },
  ]
}
