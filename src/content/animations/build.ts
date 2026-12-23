import { ZERO_POSE, resolveRig } from '../../domain/mascot/skeleton'
import type {
  HighlightJoint,
  JointAngles,
  SceneProp,
  Side,
  Target,
  WolfAnimationClip,
  WolfExpression,
  WolfKeyframe,
  WolfRigging,
  WolfView,
} from '../../domain/mascot/types'

export type Pose = Partial<JointAngles>

type FrameOptions = {
  face?: WolfExpression
  /** Apoyos solo de este fotograma: se convierten en ángulos. */
  hands?: { L?: Target; R?: Target }
  feet?: { L?: Target; R?: Target }
  flipElbow?: readonly Side[]
}

export type Frame = readonly [at: number, pose: Pose, options?: FrameOptions]

type ClipSpec = {
  view: WolfView
  /** Duración del ciclo en ms. */
  ms: number
  /** Articulaciones que se destacan. */
  on: readonly HighlightJoint[]
  rig: WolfRigging
  frames: readonly Frame[]
  scene?: readonly SceneProp[]
  camera?: readonly [number, number, number]
  /** Fotograma para movimiento reducido; por defecto, el segundo. */
  still?: number
}

/** Construye el clip de un ejercicio. */
export function clip(id: string, spec: ClipSpec): WolfAnimationClip {
  const { view, rig, frames } = spec
  const keyframes = frames.map(([at, pose, options = {}]): WolfKeyframe => {
    const { hands, feet, face, flipElbow } = options
    if (!hands && !feet) return { at, joints: pose, expression: face }
    const solved = resolveRig({ ...ZERO_POSE, ...pose }, view, {
      ...rig,
      hands: { ...rig.hands, ...hands },
      feet: { ...rig.feet, ...feet },
      flipElbow: flipElbow ?? rig.flipElbow,
    })
    const joints: Record<string, number> = { ...pose }
    for (const side of ['L', 'R'] as const) {
      if (hands?.[side]) {
        joints[`shoulder${side}`] = solved[`shoulder${side}`]
        joints[`elbow${side}`] = solved[`elbow${side}`]
      }
      if (feet?.[side]) {
        joints[`hip${side}`] = solved[`hip${side}`]
        joints[`knee${side}`] = solved[`knee${side}`]
        joints[`ankle${side}`] = solved[`ankle${side}`]
      }
    }
    return { at, joints, expression: face }
  })
  return {
    id,
    view,
    cycleDurationMs: spec.ms,
    highlightJoints: spec.on,
    keyframes,
    rig,
    scene: spec.scene,
    camera: spec.camera,
    stillAt: spec.still ?? frames[1]?.[0] ?? 0,
  }
}

/** Repetición: ida, pausa breve y vuelta. */
export function rep(
  from: Pose,
  to: Pose,
  options: { from?: FrameOptions; to?: FrameOptions; hold?: number } = {},
): Frame[] {
  const hold = options.hold ?? 0.15
  return [
    [0, from, options.from ?? { face: 'focused' }],
    [0.5 - hold / 2, to, options.to],
    [0.5 + hold / 2, to, options.to],
  ]
}

/** Postura mantenida: solo se mueve la respiración. */
export function hold(
  pose: Pose,
  options: FrameOptions = {},
  deeper: Pose = {},
): Frame[] {
  const face = options.face ?? 'smirk-rebel'
  return [
    [0, pose, { ...options, face }],
    [0.45, { ...pose, breath: 1, ...deeper }, { ...options, face }],
  ]
}

/** La misma pose con los lados cambiados. */
export function swap(pose: Pose): Pose {
  return Object.fromEntries(
    Object.entries(pose).map(([name, value]) => {
      if (name.endsWith('L')) return [`${name.slice(0, -1)}R`, value]
      if (name.endsWith('R')) return [`${name.slice(0, -1)}L`, value]
      return name === 'headTurn' || name === 'torsoTurn' || name === 'shift'
        ? [name, -value]
        : [name, value]
    }),
  )
}

/** Las dos piernas (o brazos) iguales. */
export function both(pose: Record<string, number>): Pose {
  return Object.fromEntries(
    Object.entries(pose).flatMap(([name, value]) => [
      [`${name}L`, value],
      [`${name}R`, value],
    ]),
  )
}

/** Altura del tobillo y de la muñeca apoyados en el suelo. */
export const FOOT = 349
export const HAND = 353
/** Tobillo del pie de puntillas. */
export const TIPTOE = 337
