import type { BreathPhase } from '../breathing/types'
import type {
  JointAngles,
  JointName,
  WolfAnimationClip,
  WolfExpression,
} from './types'
import { NEUTRAL } from './poses'
import { ZERO_POSE, resolveRig } from './skeleton'

export type WolfFrame = { joints: JointAngles; expression: WolfExpression }

const DEFAULT_EXPRESSION: WolfExpression = 'smirk-rebel'

/** Arranca y frena suave entre fotogramas. */
function ease(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2
}

type Timed = { readonly at: number; readonly expression?: WolfExpression }

/** Entre qué fotogramas cae un punto del ciclo y cuánto va del uno al otro. */
export function framesAt<T extends Timed>(
  frames: readonly T[],
  progress: number,
  loop = true,
): { from: T; to: T; t: number; expression: WolfExpression } {
  const time = loop
    ? progress - Math.floor(progress)
    : Math.min(1, Math.max(0, progress))
  let index = 0
  while (index + 1 < frames.length && frames[index + 1]!.at <= time) {
    index += 1
  }
  const from = frames[index]!
  const last = index === frames.length - 1
  const to = last ? (loop ? frames[0]! : from) : frames[index + 1]!
  const end = last ? 1 : to.at
  return {
    from,
    to,
    t: end > from.at ? ease((time - from.at) / (end - from.at)) : 0,
    expression:
      frames.slice(0, index + 1).findLast((frame) => frame.expression)
        ?.expression ?? DEFAULT_EXPRESSION,
  }
}

/** Pose y expresión en un punto del ciclo (0..1; más allá, da la vuelta). */
export function sampleClip(
  clip: WolfAnimationClip,
  progress: number,
): WolfFrame {
  const { from, to, t, expression } = framesAt(
    clip.keyframes,
    progress,
    clip.loop,
  )

  // Con apoyos, la pose parte de cero: la postura la describe el propio clip.
  const neutral = clip.rig ? ZERO_POSE : NEUTRAL[clip.view]
  const joints = { ...neutral } as Record<JointName, number>
  for (const name of Object.keys(neutral) as JointName[]) {
    const a = from.joints[name] ?? neutral[name]
    const b = to.joints[name] ?? neutral[name]
    joints[name] = a + (b - a) * t
  }

  return {
    joints: clip.rig ? resolveRig(joints, clip.view, clip.rig) : joints,
    expression,
  }
}

/**
 * Aire en el pecho según la fase y su avance (0..1). Es el `progress` del clip
 * `floki-breathe-cycle`, así Floki respira al ritmo exacto de la sesión.
 */
export function breathFullness(phase: BreathPhase, progress: number): number {
  const t = Math.min(1, Math.max(0, progress))
  switch (phase) {
    case 'inhale':
      return t
    case 'hold-in':
      return 1
    case 'exhale':
      return 1 - t
    case 'hold-out':
      return 0
  }
}
