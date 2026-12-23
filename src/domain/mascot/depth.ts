import { framesAt, sampleClip } from './interpolate'
import {
  OUT,
  X,
  Y,
  around,
  fromAxes,
  fromTurn,
  multiply,
  subtract,
  unit,
  type LimbPose,
  type Pose3d,
  type Quat,
  type Turn,
  type Vec3,
} from './pose3d'
import { GROUND_Y, STAGE, solveSkeleton, type BoneId } from './skeleton'
import type { Side, WolfAnimationClip, WolfExpression } from './types'

/** Desde dónde se mira: grados, altura del centro y lo que abarca. */
export type Camera3d = {
  readonly azimuth: number
  readonly polar: number
  readonly focus: number
  readonly size: number
  /** Hacia dónde mira en Z: en un primer plano, donde está la zona. */
  readonly ahead?: number
}

export type LimbKey = {
  readonly to: Vec3
  readonly bend: Vec3
  /** Pie plano, palma en el suelo o (por defecto) lo que siga al miembro. */
  readonly end?: 'flat' | 'follow' | 'palm'
  /** Hacia dónde apuntan los dedos, en grados: 0 es hacia delante. */
  readonly yaw?: number
}

/** Postura escrita en 3D. */
export type Stance = {
  readonly at: number
  readonly pelvis: Vec3
  readonly turn: Turn
  readonly spine?: Turn
  readonly chest?: Turn
  readonly neck?: Turn
  readonly head?: Turn
  readonly tail?: number
  readonly breath?: number
  readonly ears?: readonly [L: number, R: number]
  readonly toes?: Readonly<Record<Side, number>>
  readonly grip?: Readonly<Record<Side, number>>
  readonly arms: Readonly<Record<Side, LimbKey>>
  readonly legs: Readonly<Record<Side, LimbKey>>
  readonly expression?: WolfExpression
}

export type Depth =
  | {
      /** El clip de perfil vale tal cual; se añade la separación lateral. */
      readonly kind: 'profile'
      readonly camera: Camera3d
      readonly toeOut: number
      /** Flexión extra del cuello: boca arriba, la cabeza en 3D abulta más. */
      readonly neckLift?: number
      readonly width: {
        readonly knee: number
        readonly ankle: number
        readonly elbow: number
        readonly wrist: number
      }
    }
  | {
      /** El clip de frente vale; se añade lo que avanza cada parte. */
      readonly kind: 'front'
      readonly camera: Camera3d
      readonly toeOut: number
      readonly forward: {
        readonly knee: number
        readonly ankle: number
        readonly elbow: number
        readonly wrist: number
      }
    }
  | {
      /** Movimiento escrito en 3D. */
      readonly kind: 'own'
      readonly camera: Camera3d
      readonly stances: readonly Stance[]
    }

type Profile = Extract<Depth, { kind: 'profile' }>
type Front = Extract<Depth, { kind: 'front' }>

/** Giro de cabeza o tronco que el dibujo de frente cuenta de -1 a 1. */
const FULL_TURN = 35
const LEVEL: Turn = [0, 0, 0]
/** Apertura de un pie plano si no se dice otra. */
const TOE_OUT = 24

function profilePose(
  clip: WolfAnimationClip,
  { width, toeOut, neckLift = 0 }: Profile,
  progress: number,
): { pose: Pose3d; expression: WolfExpression } {
  const { joints, expression } = sampleClip(clip, progress)
  const { bones } = solveSkeleton(joints, 'side')
  const point = (id: BoneId, x: number): Vec3 => [
    x,
    GROUND_Y - bones[id].y,
    bones[id].x - STAGE / 2,
  ]
  const tilt = (id: BoneId) => around(X, bones[id].rot)
  const limb = (
    side: Side,
    [root, middle, end]: readonly [BoneId, BoneId, BoneId],
    middleOut: number,
    endOut: number,
    yaw: number,
  ): LimbPose => ({
    target: point(end, OUT[side] * endOut),
    bend: subtract(point(middle, OUT[side] * middleOut), point(root, 0)),
    end: multiply(around(Y, OUT[side] * yaw), tilt(end)),
  })
  const arm = (side: Side) =>
    limb(
      side,
      [`upperArm${side}`, `forearm${side}`, `paw${side}`],
      width.elbow,
      width.wrist,
      0,
    )
  const leg = (side: Side) =>
    limb(
      side,
      [`thigh${side}`, `shin${side}`, `foot${side}`],
      width.knee,
      width.ankle,
      toeOut,
    )
  return {
    pose: {
      pelvis: point('pelvis', 0),
      turn: tilt('pelvis'),
      spine: [joints.spineRot, 0, 0],
      chest: [joints.chestRot, 0, 0],
      neck: [joints.neckRot + neckLift, 0, 0],
      head: [joints.headRot, 0, 0],
      tail: joints.tailRot,
      breath: joints.breath,
      ears: [joints.earLRot, joints.earRRot],
      toes: { L: joints.toeL, R: joints.toeR },
      grip: { L: joints.gripL, R: joints.gripR },
      arms: { L: arm('L'), R: arm('R') },
      legs: { L: leg('L'), R: leg('R') },
    },
    expression,
  }
}

function frontPose(
  clip: WolfAnimationClip,
  { forward, toeOut }: Front,
  progress: number,
): { pose: Pose3d; expression: WolfExpression } {
  const { joints, expression } = sampleClip(clip, progress)
  const { bones } = solveSkeleton(joints, 'front')
  const point = (id: BoneId, z: number): Vec3 => [
    bones[id].x - STAGE / 2,
    GROUND_Y - bones[id].y,
    z,
  ]
  // En pantalla, girar a la derecha es ladearse hacia +X.
  const lean = (degrees: number, twist = 0): Turn => [
    0,
    twist * FULL_TURN,
    0 - degrees,
  ]
  const arm = (side: Side): LimbPose => ({
    target: point(`paw${side}`, forward.wrist),
    bend: subtract(
      point(`forearm${side}`, forward.elbow),
      point(`upperArm${side}`, 0),
    ),
  })
  const leg = (side: Side): LimbPose => ({
    target: point(`foot${side}`, forward.ankle),
    bend: subtract(
      point(`shin${side}`, forward.knee),
      point(`thigh${side}`, 0),
    ),
    end: around(Y, OUT[side] * toeOut),
  })
  return {
    pose: {
      pelvis: point('pelvis', 0),
      turn: fromTurn(lean(joints.pelvisRot)),
      spine: lean(joints.spineRot),
      chest: lean(joints.chestRot, joints.torsoTurn),
      neck: lean(joints.neckRot),
      head: lean(joints.headRot, joints.headTurn),
      tail: joints.tailRot,
      breath: joints.breath,
      ears: [joints.earLRot, joints.earRRot],
      toes: { L: joints.toeL, R: joints.toeR },
      grip: { L: joints.gripL, R: joints.gripR },
      arms: { L: arm('L'), R: arm('R') },
      legs: { L: leg('L'), R: leg('R') },
    },
    expression,
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
]
/** Por el camino corto: de 350° a 10° se pasa por 0°. */
const mixAngle = (a: number, b: number, t: number) =>
  a + (((((b - a + 180) % 360) + 360) % 360) - 180) * t

function endTurn(
  side: Side,
  from: LimbKey,
  to: LimbKey,
  t: number,
): Quat | undefined {
  const { end } = from
  if (!end || end === 'follow') return undefined
  const rest = end === 'flat' ? OUT[side] * TOE_OUT : 0
  const yaw = mixAngle(from.yaw ?? rest, to.yaw ?? rest, t)
  if (end === 'flat') return around(Y, yaw)
  // Palma abajo: los dedos, que en reposo cuelgan, apuntan a `yaw`.
  const angle = (yaw * Math.PI) / 180
  const wrist: Vec3 = [-Math.sin(angle), 0, -Math.cos(angle)]
  return fromAxes([-wrist[2], 0, wrist[0]], wrist, Y)
}

function ownPose({
  from,
  to,
  t,
}: {
  from: Stance
  to: Stance
  t: number
}): Pose3d {
  const turn = (name: 'spine' | 'chest' | 'neck' | 'head') =>
    mix3(from[name] ?? LEVEL, to[name] ?? LEVEL, t)
  const limb = (side: Side, a: LimbKey, b: LimbKey): LimbPose => {
    const end = endTurn(side, a, b, t)
    return {
      target: mix3(a.to, b.to, t),
      bend: unit(mix3(a.bend, b.bend, t)) ?? a.bend,
      ...(end && { end }),
    }
  }
  const limbs = (name: 'arms' | 'legs') => ({
    L: limb('L', from[name].L, to[name].L),
    R: limb('R', from[name].R, to[name].R),
  })
  const sides = (name: 'toes' | 'grip') => ({
    L: mix(from[name]?.L ?? 0, to[name]?.L ?? 0, t),
    R: mix(from[name]?.R ?? 0, to[name]?.R ?? 0, t),
  })
  return {
    pelvis: mix3(from.pelvis, to.pelvis, t),
    turn: fromTurn(mix3(from.turn, to.turn, t)),
    spine: turn('spine'),
    chest: turn('chest'),
    neck: turn('neck'),
    head: turn('head'),
    tail: mix(from.tail ?? 0, to.tail ?? 0, t),
    breath: mix(from.breath ?? 0, to.breath ?? 0, t),
    ears: [
      mix(from.ears?.[0] ?? 0, to.ears?.[0] ?? 0, t),
      mix(from.ears?.[1] ?? 0, to.ears?.[1] ?? 0, t),
    ],
    toes: sides('toes'),
    grip: sides('grip'),
    arms: limbs('arms'),
    legs: limbs('legs'),
  }
}

/** Postura 3D en un punto del ciclo, si el clip sabe hacerse en 3D. */
export function sampleDepth(
  clip: WolfAnimationClip,
  progress: number,
): { pose: Pose3d; expression: WolfExpression } | undefined {
  const { depth } = clip
  if (!depth) return undefined
  if (depth.kind === 'profile') return profilePose(clip, depth, progress)
  if (depth.kind === 'front') return frontPose(clip, depth, progress)
  const frames = framesAt(depth.stances, progress, clip.loop)
  return { pose: ownPose(frames), expression: frames.expression }
}
