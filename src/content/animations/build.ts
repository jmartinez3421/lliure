import type { Depth, Extra, LimbKey, Stance } from '../../domain/mascot/depth'
import type { Vec3 } from '../../domain/mascot/pose3d'
import { framesAt } from '../../domain/mascot/interpolate'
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
  depth?: Depth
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
    depth: spec.depth,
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

const other = { pawL: 'pawR', pawR: 'pawL' } as const
/** Una postura 3D con los lados cambiados. Restar de 0 evita el -0. */
export function swapStance(stance: Stance, at: number): Stance {
  const limb = ({ to, bend, yaw, on, ...rest }: LimbKey): LimbKey => ({
    ...rest,
    ...(on && { on: on === 'pawL' || on === 'pawR' ? other[on] : on }),
    to: [0 - to[0], to[1], to[2]],
    bend: [0 - bend[0], bend[1], bend[2]],
    ...(yaw !== undefined && { yaw: 0 - yaw }),
  })
  const turn = (value: Stance['turn']): Stance['turn'] => [
    value[0],
    0 - value[1],
    0 - value[2],
  ]
  const across = <T>(pair: { readonly L?: T; readonly R?: T }) => ({
    ...(pair.R !== undefined && { L: pair.R }),
    ...(pair.L !== undefined && { R: pair.L }),
  })
  const palm = <T extends { readonly to: Vec3 }>(value: T | undefined) =>
    value && { ...value, to: [0 - value.to[0], value.to[1], value.to[2]] }
  return {
    ...stance,
    at,
    ...(stance.toes && { toes: { L: stance.toes.R, R: stance.toes.L } }),
    ...(stance.grip && { grip: { L: stance.grip.R, R: stance.grip.L } }),
    ...(stance.ears && { ears: [stance.ears[1], stance.ears[0]] as const }),
    ...(stance.roll && { roll: across(stance.roll) }),
    ...(stance.bent && { bent: across(stance.bent) }),
    ...(stance.palms && {
      palms: across({
        L: palm(stance.palms.L),
        R: palm(stance.palms.R),
      }) as Stance['palms'],
    }),
    pelvis: [0 - stance.pelvis[0], stance.pelvis[1], stance.pelvis[2]],
    turn: turn(stance.turn),
    spine: stance.spine && turn(stance.spine),
    chest: stance.chest && turn(stance.chest),
    neck: stance.neck && turn(stance.neck),
    head: stance.head && turn(stance.head),
    arms: { L: limb(stance.arms.R), R: limb(stance.arms.L) },
    legs: { L: limb(stance.legs.R), R: limb(stance.legs.L) },
  }
}

/**
 * Lo que se sale del plano, por momentos: entre uno y otro se pasa con la misma
 * curva que el resto del movimiento. Cada número que aparezca en un momento
 * debe aparecer en todos o valdrá 0 donde falte.
 */
export function keys(
  frames: readonly (readonly [at: number, extra: Extra])[],
): (progress: number) => Extra {
  type Tree = { readonly [name: string]: unknown }
  const mix = (a: unknown, b: unknown, t: number): unknown => {
    const sample = a ?? b
    if (typeof sample === 'number') {
      const [from, to] = [Number(a ?? 0), Number(b ?? 0)]
      return from + (to - from) * t
    }
    if (Array.isArray(sample)) {
      return sample.map((_, index) =>
        mix(
          (a as Tree | undefined)?.[index],
          (b as Tree | undefined)?.[index],
          t,
        ),
      )
    }
    if (typeof sample !== 'object') return sample
    const [from, to] = [(a ?? {}) as Tree, (b ?? {}) as Tree]
    return Object.fromEntries(
      [...new Set([...Object.keys(from), ...Object.keys(to)])].map((name) => [
        name,
        mix(from[name], to[name], t),
      ]),
    )
  }
  const timed = frames.map(([at, extra]) => ({ at, extra }))
  return (progress) => {
    const { from, to, t } = framesAt(timed, progress)
    return mix(from.extra, to.extra, t) as Extra
  }
}
