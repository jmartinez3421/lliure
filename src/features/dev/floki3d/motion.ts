// PRUEBA DESECHABLE: de los clips actuales a poses en 3D.
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { FOOT, both, clip } from '@/content/animations/build'
import { hipClips } from '@/content/animations/hips'
import { sampleDepth } from '@/domain/mascot/depth'
import type { LimbPose } from '@/domain/mascot/pose3d'
import { BONE } from '@/domain/mascot/skeleton'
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

/** La postura del dominio, con los tipos de `three` que usa esta prueba. */
const fromDepth =
  (source: WolfAnimationClip) =>
  (at: number): Pose3d => {
    const { pose, expression } = sampleDepth(source, at)!
    const limb = ({ target, bend, end }: LimbPose): Limb => ({
      target: new Vector3(...target),
      pole: new Vector3(...target).addScaledVector(new Vector3(...bend), 1000),
      ...(end && { end: new Quaternion(...end) }),
    })
    return {
      pelvis: new Vector3(...pose.pelvis),
      turn: new Quaternion(...pose.turn),
      spine: [pose.spine[0], pose.spine[1]],
      chest: [pose.chest[0], pose.chest[1]],
      neck: [pose.neck[0], pose.neck[1]],
      head: [pose.head[0], pose.head[1]],
      tail: pose.tail,
      breath: pose.breath,
      expression,
      arms: { L: limb(pose.arms.L), R: limb(pose.arms.R) },
      legs: { L: limb(pose.legs.L), R: limb(pose.legs.R) },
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
  depth: {
    kind: 'profile',
    camera: { azimuth: -52, polar: 78, focus: 163, size: 385 },
    toeOut: 16,
    width: { knee: 34, ankle: 25, elbow: 36, wrist: 24 },
  },
})

const find = (id: string) => hipClips.find((item) => item.id === id)!

const show = (
  id: string,
  name: string,
  origin: string,
  clip: WolfAnimationClip,
): Exercise3d => ({
  id,
  name,
  origin,
  clip,
  camera: clip.depth!.camera,
  pose: fromDepth(clip),
})

export const EXERCISES: readonly Exercise3d[] = [
  show(
    'squat',
    'Sentadilla',
    'Movimiento de perfil escrito para la prueba; no está en el catálogo.',
    squat,
  ),
  show(
    'bridge',
    'Puente con marcha',
    'Datos de la app; solo se añade la separación de los lados.',
    find('glute-bridge-march'),
  ),
  show(
    'ninety',
    '90/90',
    'Rehecho en 3D: tronco alto y sin manos, como piden las instrucciones.',
    find('hip-90-90-switch'),
  ),
  show(
    'assisted',
    'Sentadilla asistida',
    'Datos de la app; falta dibujar el apoyo de las manos.',
    find('assisted-deep-squat-hold'),
  ),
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
