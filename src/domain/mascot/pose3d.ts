import { BONE } from './skeleton'
import type { HighlightJoint, Side } from './types'

/**
 * Postura de Floki en 3D. +Y arriba con el suelo en 0, mira a +Z y su izquierda
 * es +X; las unidades son las del escenario 2D.
 */
export type Vec3 = readonly [x: number, y: number, z: number]
export type Quat = readonly [x: number, y: number, z: number, w: number]

/** Flexión, giro lateral e inclinación, en grados. */
export type Turn = readonly [flex: number, twist: number, lean: number]

export type LimbPose = {
  /** Muñeca o tobillo. */
  readonly target: Vec3
  /** Hacia dónde dobla el codo o la rodilla. */
  readonly bend: Vec3
  /** Giro de la mano o el pie; si falta, sigue al hueso. */
  readonly end?: Quat
}

export type Pose3d = {
  readonly pelvis: Vec3
  readonly turn: Quat
  readonly spine: Turn
  readonly chest: Turn
  readonly neck: Turn
  readonly head: Turn
  readonly tail: number
  readonly breath: number
  /** Lo que se deslizan los hombros sobre el tórax. */
  readonly shoulders?: { readonly forward: number; readonly up: number }
  /** Orejas en grados: positivo, caídas hacia fuera. */
  readonly ears?: readonly [L: number, R: number]
  /** Dedos de los pies en grados: positivo, hacia arriba. */
  readonly toes?: Readonly<Record<Side, number>>
  /** El gordo, si va por su cuenta. */
  readonly bigToes?: Readonly<Record<Side, number>>
  /** Manos: -1 abierta, 0 relajada, 1 puño. */
  readonly grip?: Readonly<Record<Side, number>>
  readonly arms: Readonly<Record<Side, LimbPose>>
  readonly legs: Readonly<Record<Side, LimbPose>>
}

type LimbBone = 'upperArm' | 'forearm' | 'paw' | 'thigh' | 'shin' | 'foot'
export type Bone3d =
  'pelvis' | 'spine' | 'chest' | 'neck' | 'head' | `${LimbBone}${Side}`

export type BonePose = { readonly position: Vec3; readonly rotation: Quat }

export type Solved3d = {
  readonly bones: Readonly<Record<Bone3d, BonePose>>
  readonly marks: Readonly<Record<HighlightJoint, readonly Vec3[]>>
  /** Lo que le falta a cada extremo para llegar a su apoyo. */
  readonly misses: Readonly<Record<`${'arm' | 'leg'}${Side}`, number>>
}

export const SIDES = ['L', 'R'] as const
/** La cabeza es algo mayor que en el dibujo. */
export const HEAD_SIZE = 1.1
/** Signo de cada lado en el eje X. */
export const OUT = { L: 1, R: -1 } as const
/** Separación lateral de las articulaciones. */
export const HIP = 14
export const SHOULDER = 30
/** Lo que suben los hombros con el pecho lleno. */
const SHRUG = 1.5
/** Apertura natural de un pie apoyado y caída del que cuelga. */
const TOE_OUT = 24
const FOOT_DROP = 14

const DOWN: Vec3 = [0, -1, 0]
export const X: Vec3 = [1, 0, 0]
export const Y: Vec3 = [0, 1, 0]
export const Z: Vec3 = [0, 0, 1]

export const add = (a: Vec3, b: Vec3, scale = 1): Vec3 => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
]
export const subtract = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1)
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const length = (a: Vec3) => Math.hypot(...a)

/** Dirección unitaria, o `undefined` si no hay ninguna clara. */
export function unit(a: Vec3): Vec3 | undefined {
  const size = length(a)
  return size > 1e-6 ? [a[0] / size, a[1] / size, a[2] / size] : undefined
}
/** Parte de `a` perpendicular a una dirección unitaria. */
export const across = (a: Vec3, direction: Vec3) =>
  unit(add(a, direction, -dot(a, direction)))

export const multiply = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]

export function rotate(v: Vec3, q: Quat): Vec3 {
  const axis: Vec3 = [q[0], q[1], q[2]]
  const t = cross(axis, v)
  const double: Vec3 = [t[0] * 2, t[1] * 2, t[2] * 2]
  return add(add(v, double, q[3]), cross(axis, double))
}

export function around(axis: Vec3, degrees: number): Quat {
  const half = (degrees * Math.PI) / 360
  const sin = Math.sin(half)
  return [axis[0] * sin, axis[1] * sin, axis[2] * sin, Math.cos(half)]
}

/** Primero gira, luego flexiona y al final inclina. */
export const fromTurn = ([flex, twist, lean]: Turn): Quat =>
  multiply(multiply(around(Y, twist), around(X, flex)), around(Z, lean))

function normalize(q: Quat): Quat {
  const size = Math.hypot(...q)
  return [q[0] / size, q[1] / size, q[2] / size, q[3] / size]
}

/** Giro más corto que lleva un hueso en reposo (hacia abajo) a su dirección. */
export function pointing(direction: Vec3): Quat {
  const w = 1 + dot(DOWN, direction)
  if (w < 1e-6) return [1, 0, 0, 0]
  return normalize([...cross(DOWN, direction), w])
}

/** Giro cuyos ejes X, Y y Z son los dados. */
export function fromAxes(x: Vec3, y: Vec3, z: Vec3): Quat {
  const trace = x[0] + y[1] + z[2]
  if (trace > 0) {
    const s = 2 * Math.sqrt(trace + 1)
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = 2 * Math.sqrt(1 + x[0] - y[1] - z[2])
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]
  }
  if (y[1] > z[2]) {
    const s = 2 * Math.sqrt(1 + y[1] - x[0] - z[2])
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]
  }
  const s = 2 * Math.sqrt(1 + z[2] - x[0] - y[1])
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]
}

export function between(a: Quat, b: Quat, t: number): Quat {
  let cos = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
  const sign = cos < 0 ? -1 : 1
  cos *= sign
  const angle = Math.acos(Math.min(1, cos))
  const [p, q] =
    angle < 1e-4
      ? [1 - t, t * sign]
      : [
          Math.sin((1 - t) * angle) / Math.sin(angle),
          (Math.sin(t * angle) / Math.sin(angle)) * sign,
        ]
  return normalize([
    a[0] * p + b[0] * q,
    a[1] * p + b[1] * q,
    a[2] * p + b[2] * q,
    a[3] * p + b[3] * q,
  ])
}

/** Dos huesos hasta un punto. Si no alcanza, se estira hacia él. */
function reach(
  from: Vec3,
  { target, bend }: LimbPose,
  first: number,
  second: number,
) {
  const gap = subtract(target, from)
  const wanted = length(gap)
  const direction = unit(gap) ?? DOWN
  const distance = Math.max(
    Math.abs(first - second) + 0.01,
    Math.min(wanted, first + second - 0.01),
  )
  const side = across(bend, direction) ?? across(Z, direction) ?? X
  const along = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance)
  const height = Math.sqrt(Math.max(0, first ** 2 - along ** 2))
  const middle = add(add(from, direction, along), side, height)
  return {
    middle,
    end: add(from, direction, distance),
    side,
    miss: Math.abs(wanted - distance),
  }
}

/** Plano si la pierna cae vertical; de canto si está tumbada. */
function footTurn(side: Side, knee: Vec3, ankle: Vec3, bend: Vec3): Quat {
  const shin = unit(subtract(knee, ankle)) ?? Y
  const forward = across(bend, shin) ?? Z
  const following = multiply(
    fromAxes(cross(shin, forward), shin, forward),
    around(X, FOOT_DROP),
  )
  const t = Math.min(1, Math.max(0, (shin[1] - 0.25) / 0.5))
  return between(following, around(Y, OUT[side] * TOE_OUT), t * t * (3 - 2 * t))
}

/** Más allá de esto está boca arriba y la cola estorba. */
const SUPINE = -100
/** Dónde se doblan los dedos, en el pie y en la mano. */
export const TOE_JOINT: Vec3 = [0, -8, 13]
export const FINGER_JOINT: Vec3 = [0, -8, 0]
/** Base de la cola en la pelvis. */
export const TAIL_BASE: Vec3 = [0, 2, -18]

/**
 * Giro de la cola respecto a la pelvis. Boca arriba se tiende en el suelo, a un
 * lado (`side`) y hacia la cabeza, para no tapar cadera ni piernas.
 */
export function tailTurn(tail: number, side: 1 | -1, sway = 0): Quat {
  if (tail >= SUPINE) return fromTurn([tail, 0, sway])
  const curl: Vec3 = [-side * 0.6, 0.8, 0]
  const along: Vec3 = [-side * 0.8, -0.6, 0]
  return fromAxes(cross(curl, along), curl, along)
}

/** Cinemática: de una postura a la posición y el giro de cada hueso. */
export function solvePose3d(pose: Pose3d): Solved3d {
  const attach = (parent: BonePose, at: Vec3, turn: Turn): BonePose => ({
    position: add(parent.position, rotate(at, parent.rotation)),
    rotation: multiply(parent.rotation, fromTurn(turn)),
  })
  const pelvis: BonePose = { position: pose.pelvis, rotation: pose.turn }
  const spine = attach(pelvis, [0, 8, 0], pose.spine)
  const chest = attach(spine, [0, BONE.spine, 0], pose.chest)
  const neck = attach(chest, [0, BONE.chest, 3], pose.neck)
  const head = attach(neck, [0, BONE.neck, 0], pose.head)
  const on = ({ position, rotation }: BonePose, at: Vec3) =>
    add(position, rotate(at, rotation))
  const bone = (from: Vec3, to: Vec3): BonePose => ({
    position: from,
    rotation: pointing(unit(subtract(to, from)) ?? DOWN),
  })

  const side = (key: Side) => {
    const shoulder = on(chest, [
      OUT[key] * SHOULDER,
      BONE.chest - 13 + pose.breath * SHRUG + (pose.shoulders?.up ?? 0),
      pose.shoulders?.forward ?? 0,
    ])
    const arm = reach(shoulder, pose.arms[key], BONE.upperArm, BONE.forearm)
    const forearm = bone(arm.middle, arm.end)
    const hip = on(pelvis, [OUT[key] * HIP, -6, 0])
    const leg = reach(hip, pose.legs[key], BONE.thigh, BONE.shin)
    return {
      upperArm: bone(shoulder, arm.middle),
      forearm,
      paw: {
        position: arm.end,
        rotation: pose.arms[key].end ?? forearm.rotation,
      },
      thigh: bone(hip, leg.middle),
      shin: bone(leg.middle, leg.end),
      foot: {
        position: leg.end,
        rotation:
          pose.legs[key].end ?? footTurn(key, leg.middle, leg.end, leg.side),
      },
      misses: { arm: arm.miss, leg: leg.miss },
    }
  }
  const L = side('L')
  const R = side('R')
  const both = (name: LimbBone) => [L[name].position, R[name].position]

  return {
    bones: {
      pelvis,
      spine,
      chest,
      neck,
      head,
      upperArmL: L.upperArm,
      forearmL: L.forearm,
      pawL: L.paw,
      thighL: L.thigh,
      shinL: L.shin,
      footL: L.foot,
      upperArmR: R.upperArm,
      forearmR: R.forearm,
      pawR: R.paw,
      thighR: R.thigh,
      shinR: R.shin,
      footR: R.foot,
    },
    marks: {
      neck: [neck.position],
      shoulders: both('upperArm'),
      thoracic: [on(chest, [0, 16, -8])],
      lumbar: [on(spine, [0, 12, -8])],
      hips: both('thigh'),
      knees: both('shin'),
      ankles: both('foot'),
      wrists: both('paw'),
    },
    misses: {
      armL: L.misses.arm,
      armR: R.misses.arm,
      legL: L.misses.leg,
      legR: R.misses.leg,
    },
  }
}

/** La misma postura con los lados cambiados. Restar de 0 evita el -0. */
export function mirrorPose3d(pose: Pose3d): Pose3d {
  const vec = ([x, y, z]: Vec3): Vec3 => [0 - x, y, z]
  const quat = ([x, y, z, w]: Quat): Quat => [x, 0 - y, 0 - z, w]
  const turn = ([flex, twist, lean]: Turn): Turn => [flex, 0 - twist, 0 - lean]
  const limb = ({ target, bend, end }: LimbPose): LimbPose => ({
    target: vec(target),
    bend: vec(bend),
    ...(end && { end: quat(end) }),
  })
  return {
    ...pose,
    pelvis: vec(pose.pelvis),
    turn: quat(pose.turn),
    spine: turn(pose.spine),
    chest: turn(pose.chest),
    neck: turn(pose.neck),
    head: turn(pose.head),
    ...(pose.ears && { ears: [pose.ears[1], pose.ears[0]] as const }),
    ...(pose.toes && { toes: { L: pose.toes.R, R: pose.toes.L } }),
    ...(pose.bigToes && {
      bigToes: { L: pose.bigToes.R, R: pose.bigToes.L },
    }),
    ...(pose.grip && { grip: { L: pose.grip.R, R: pose.grip.L } }),
    arms: { L: limb(pose.arms.R), R: limb(pose.arms.L) },
    legs: { L: limb(pose.legs.R), R: limb(pose.legs.L) },
  }
}
