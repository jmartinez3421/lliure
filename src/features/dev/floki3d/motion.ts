// PRUEBA DESECHABLE: de los clips actuales a poses en 3D.
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { FOOT, both, clip } from '@/content/animations/build'
import { hipClips } from '@/content/animations/hips'
import { sampleClip } from '@/domain/mascot/interpolate'
import { BONE, GROUND_Y, solveSkeleton } from '@/domain/mascot/skeleton'
import type {
  HighlightJoint,
  WolfAnimationClip,
  WolfExpression,
} from '@/domain/mascot/types'
import type { Floki3d } from './model'

const SIDES = ['L', 'R'] as const
type Side = (typeof SIDES)[number]
const OUT = { L: 1, R: -1 } as const
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const DOWN = new Vector3(0, -1, 0)
const rad = MathUtils.degToRad

type Limb = { target: Vector3; pole: Vector3; end?: Quaternion }
export type Pose3d = {
  pelvis: Vector3
  turn: Quaternion
  /** Giro de columna, pecho, cuello y cabeza: flexión, giro lateral. */
  spine: readonly [number, number]
  chest: readonly [number, number]
  neck: readonly [number, number]
  head: readonly [number, number]
  tail: number
  breath: number
  arms: Record<Side, Limb>
  legs: Record<Side, Limb>
  expression: WolfExpression
}

export type Exercise3d = {
  id: string
  name: string
  origin: string
  /** El mismo ejercicio en el dibujo actual. */
  clip: WolfAnimationClip
  camera: { azimuth: number; polar: number; focus: number; size: number }
  pose(at: number): Pose3d
}

/** Un clip de perfil tal cual: solo hay que decir cuánto se abren los lados. */
function fromSide(
  source: WolfAnimationClip,
  width: { knee: number; ankle: number; elbow: number; wrist: number },
  toeOut: number,
): (at: number) => Pose3d {
  return (at) => {
    const { joints, expression } = sampleClip(source, at)
    const { bones } = solveSkeleton(joints, 'side')
    const point = (name: keyof typeof bones, x: number) =>
      new Vector3(x, GROUND_Y - bones[name].y, bones[name].x - 200)
    const tilt = (name: keyof typeof bones) =>
      new Quaternion().setFromAxisAngle(X, rad(bones[name].rot))
    const limb = (
      middle: keyof typeof bones,
      end: keyof typeof bones,
      side: Side,
      out: number,
      endOut: number,
      yaw: number,
    ): Limb => ({
      target: point(end, OUT[side] * endOut),
      pole: point(middle, OUT[side] * out),
      end: new Quaternion()
        .setFromAxisAngle(Y, OUT[side] * rad(yaw))
        .multiply(tilt(end)),
    })
    return {
      pelvis: point('pelvis', 0),
      turn: tilt('pelvis'),
      spine: [joints.spineRot, 0],
      chest: [joints.chestRot, 0],
      neck: [joints.neckRot, 0],
      head: [joints.headRot, 0],
      tail: joints.tailRot,
      breath: joints.breath,
      expression,
      arms: {
        L: limb('forearmL', 'pawL', 'L', width.elbow, width.wrist, 0),
        R: limb('forearmR', 'pawR', 'R', width.elbow, width.wrist, 0),
      },
      legs: {
        L: limb('shinL', 'footL', 'L', width.knee, width.ankle, toeOut),
        R: limb('shinR', 'footR', 'R', width.knee, width.ankle, toeOut),
      },
    }
  }
}

/** Sentadilla de prueba, escrita con el mismo formato que las demás. */
const squat = clip('spike-squat', {
  view: 'side',
  ms: 4200,
  on: ['hips', 'knees'],
  rig: {
    anchor: { bone: 'pelvis', x: 192, y: 312 },
    feet: { L: [196, FOOT], R: [196, FOOT] },
    flat: ['L', 'R'],
  },
  frames: [
    [
      0,
      { lift: 80, shift: 2, tailRot: 8, ...both({ shoulder: 6, elbow: 12 }) },
      { face: 'focused' },
    ],
    [
      0.42,
      {
        lift: 0,
        shift: -30,
        pelvisRot: 26,
        spineRot: 10,
        neckRot: -14,
        headRot: -12,
        tailRot: 0,
        ...both({ shoulder: 112, elbow: 14 }),
      },
      { face: 'effort' },
    ],
    [
      0.54,
      {
        lift: 0,
        shift: -30,
        pelvisRot: 26,
        spineRot: 10,
        neckRot: -14,
        headRot: -12,
        tailRot: 0,
        ...both({ shoulder: 112, elbow: 14 }),
      },
      { face: 'effort' },
    ],
  ],
  still: 0.48,
})

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/**
 * 90/90 rehecho en 3D: los pies quedan plantados y las rodillas caen a un lado
 * y a otro mientras la pelvis gira.
 */
function ninety(at: number): Pose3d {
  const t = at - Math.floor(at)
  const s =
    t < 0.12
      ? 1
      : t < 0.5
        ? 1 - 2 * ease((t - 0.12) / 0.38)
        : t < 0.62
          ? -1
          : -1 + 2 * ease((t - 0.62) / 0.38)
  const down = Math.abs(s)
  const up = 1 - down * down
  const yaw = s * 62
  const turn = new Quaternion()
    .setFromAxisAngle(Y, rad(yaw))
    .multiply(new Quaternion().setFromAxisAngle(X, rad(-26 * up + 4 * down)))
  const pelvis = new Vector3(0, 25, -14)
  const fall = s * (Math.PI / 2) * 1.02
  const leg = (side: Side): Limb => {
    const target = new Vector3(OUT[side] * 55, 13 - 2 * down, 40)
    const pole = new Vector3(Math.sin(fall), Math.cos(fall), 0)
      .multiplyScalar(200)
      .add(target)
    return { target, pole }
  }
  const arm = (side: Side): Limb => {
    const around = new Quaternion().setFromAxisAngle(Y, rad(yaw * 0.75))
    const target = new Vector3(OUT[side] * 46, 9, -46)
      .applyQuaternion(around)
      .add(new Vector3(0, 0, -14))
    const back = new Vector3(OUT[side] * 0.35, 0, -1).applyQuaternion(around)
    const basis = new Matrix4().makeBasis(
      new Vector3().crossVectors(back.clone().negate().normalize(), Y),
      back.clone().negate().normalize(),
      Y,
    )
    return {
      target,
      pole: target
        .clone()
        .add(new Vector3(0, 60, -120).applyQuaternion(around)),
      end: new Quaternion().setFromRotationMatrix(basis),
    }
  }
  return {
    pelvis,
    turn,
    spine: [6 * up + 2, -s * 9],
    chest: [6 * up + 2, -s * 12],
    neck: [8 * up, -s * 10],
    head: [4, -s * 14],
    tail: -28,
    breath: up,
    expression: down > 0.9 ? 'focused' : 'smirk-rebel',
    arms: { L: arm('L'), R: arm('R') },
    legs: { L: leg('L'), R: leg('R') },
  }
}

const find = (id: string) => hipClips.find((item) => item.id === id)!

export const EXERCISES: readonly Exercise3d[] = [
  {
    id: 'squat',
    name: 'Sentadilla',
    origin:
      'Mismos datos en los dos: un movimiento de perfil escrito para la prueba.',
    clip: squat,
    camera: { azimuth: -52, polar: 78, focus: 163, size: 385 },
    pose: fromSide(squat, { knee: 34, ankle: 25, elbow: 36, wrist: 24 }, 16),
  },
  {
    id: 'bridge',
    name: 'Puente con marcha',
    origin:
      'Datos de la app sin tocar; solo se añade la separación de los lados.',
    clip: find('glute-bridge-march'),
    camera: { azimuth: -58, polar: 70, focus: 50, size: 330 },
    pose: fromSide(
      find('glute-bridge-march'),
      { knee: 17, ankle: 17, elbow: 46, wrist: 48 },
      4,
    ),
  },
  {
    id: 'ninety',
    name: '90/90',
    origin:
      'Movimiento rehecho en 3D: el dibujo lo simula encogiendo las piernas.',
    clip: find('hip-90-90-switch'),
    camera: { azimuth: 0, polar: 58, focus: 88, size: 330 },
    pose: ninety,
  },
]

const tailTurn = new Quaternion()
const scratch = {
  a: new Vector3(),
  dir: new Vector3(),
  bend: new Vector3(),
  mid: new Vector3(),
  end: new Vector3(),
  basis: new Matrix4(),
}

/** Dos huesos hasta un punto, doblando hacia `pole`. */
function reach(from: Vector3, limb: Limb, first: number, second: number) {
  const { dir, bend, mid, end } = scratch
  dir.subVectors(limb.target, from)
  const distance = Math.min(dir.length(), first + second - 0.05)
  dir.normalize()
  bend.subVectors(limb.pole, from)
  bend.addScaledVector(dir, -bend.dot(dir)).normalize()
  const along = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance)
  const height = Math.sqrt(Math.max(0, first ** 2 - along ** 2))
  mid.copy(from).addScaledVector(dir, along).addScaledVector(bend, height)
  end.copy(from).addScaledVector(dir, distance)
  return { mid, end, bend }
}

/** Coloca a Floki y devuelve dónde están las zonas marcadas. */
export function applyPose3d(
  floki: Floki3d,
  pose: Pose3d,
  life: { sway: number; blink: number; tailSide: 1 | -1; snap: boolean },
  zones: readonly HighlightJoint[],
): Vector3[] {
  floki.pelvis.position.copy(pose.pelvis)
  floki.pelvis.quaternion.copy(pose.turn)
  for (const name of ['spine', 'chest', 'neck', 'head'] as const)
    floki[name].rotation.set(rad(pose[name][0]), rad(pose[name][1]), 0, 'YXZ')
  const air = 1 + pose.breath * 0.045
  floki.chest.scale.set(air, 1, air)
  floki.neck.scale.set(1 / air, 1, 1 / air)
  if (pose.tail < -100) {
    // Boca arriba aparta la cola: tendida en el suelo, tras el cuerpo y hacia
    // la cabeza, para no tapar cadera ni piernas.
    const side = life.tailSide
    const along = new Vector3(side * 0.8, 0.6, 0)
    const curl = new Vector3(-side * 0.6, 0.8, 0)
    const z = along.negate()
    tailTurn.setFromRotationMatrix(
      scratch.basis.makeBasis(new Vector3().crossVectors(curl, z), curl, z),
    )
  } else {
    tailTurn.setFromEuler(new Euler(rad(pose.tail), 0, rad(life.sway * 7)))
  }
  // Cambia de lado con suavidad si se gira la cámara.
  floki.tail.quaternion.slerp(tailTurn, life.snap ? 1 : 0.15)
  floki.ears.L.rotation.z = rad(life.sway * 1.5)
  floki.ears.R.rotation.z = rad(life.sway * 1.5)
  floki.setFace(pose.expression, life.blink)
  floki.root.updateMatrixWorld(true)

  const marks: Vector3[] = []
  const mark = (zone: HighlightJoint, p: Vector3) => {
    if (zones.includes(zone)) marks.push(p.clone())
  }
  const put = (name: keyof Floki3d['parts'], from: Vector3, to: Vector3) => {
    const part = floki.parts[name]
    part.position.copy(from)
    part.quaternion.setFromUnitVectors(
      DOWN,
      scratch.dir.subVectors(to, from).normalize(),
    )
  }
  for (const side of SIDES) {
    const hip = floki.pelvis.localToWorld(new Vector3(OUT[side] * 14, -6, 0))
    const leg = pose.legs[side]
    const l = reach(hip, leg, BONE.thigh, BONE.shin)
    const knee = l.mid.clone()
    const ankle = l.end.clone()
    put(`thigh${side}`, hip, knee)
    put(`shin${side}`, knee, ankle)
    const foot = floki.parts[`foot${side}`]
    foot.position.copy(ankle)
    if (leg.end) foot.quaternion.copy(leg.end)
    else {
      // El pie sigue a la pierna: plano con la rodilla arriba, de canto al caer.
      const shin = scratch.a.subVectors(knee, ankle).normalize()
      const forward = knee
        .clone()
        .sub(hip.clone().add(ankle).multiplyScalar(0.5))
      forward.addScaledVector(shin, -forward.dot(shin)).normalize()
      const across = new Vector3().crossVectors(shin, forward)
      foot.quaternion
        .setFromRotationMatrix(scratch.basis.makeBasis(across, shin, forward))
        .multiply(new Quaternion().setFromAxisAngle(X, rad(14)))
      const flat = new Quaternion().setFromAxisAngle(Y, OUT[side] * rad(24))
      const upright = MathUtils.smoothstep(shin.y, 0.25, 0.75)
      foot.quaternion.slerp(flat, upright)
    }
    mark('hips', hip)
    mark('knees', knee)
    mark('ankles', ankle)

    const shoulder = floki.chest.localToWorld(
      new Vector3((OUT[side] * 30) / air, BONE.chest - 13, 0),
    )
    const arm = pose.arms[side]
    const a = reach(shoulder, arm, BONE.upperArm, BONE.forearm)
    const elbow = a.mid.clone()
    const wrist = a.end.clone()
    put(`upperArm${side}`, shoulder, elbow)
    put(`forearm${side}`, elbow, wrist)
    const paw = floki.parts[`paw${side}`]
    paw.position.copy(wrist)
    paw.quaternion.copy(arm.end ?? floki.parts[`forearm${side}`].quaternion)
    mark('shoulders', shoulder)
  }
  return marks
}
