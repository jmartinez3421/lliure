import { sampleDepth } from './depth'
import {
  HEAD_SIZE,
  SIDES,
  TOE_JOINT,
  add,
  around,
  length,
  rotate,
  multiply,
  solvePose3d,
  subtract,
  tailTurn,
  TAIL_BASE,
  type Bone3d,
  type Pose3d,
  type Quat,
  type Vec3,
} from './pose3d'
import { CONTACTS, JOINT_LIMITS } from './skeleton'
import type { WolfAnimationClip } from './types'

const SAMPLES = 40
/** Lo que una mano o un pie puede quedarse corto sin que se note. */
const REACH = 1.5
/** Margen por apoyos blandos, el mismo que en el dibujo. */
const SINK = 4

/** Cuánto se dobla una articulación, en grados. */
function bending(a: Vec3, joint: Vec3, b: Vec3): number {
  const first = subtract(joint, a)
  const second = subtract(b, joint)
  const dot = first.reduce((sum, value, axis) => sum + value * second[axis]!, 0)
  const cos = dot / (length(first) * length(second))
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI
}

/** [x, y, z, radio] en la punta del pie y a lo largo de la cola enroscada. */
type Contact = readonly [x: number, y: number, z: number, radius: number]
/** Cráneo y hocico, algo más grandes que en el dibujo. */
const HEAD: readonly Contact[] = [
  [0, 41, 0, 35.5],
  [0, 28, 48, 10],
]
/** Punta de los dedos, desde donde se doblan. */
const TOES: Contact = [0, 1, 9, 6]
const TAIL: readonly Contact[] = [
  [0, -9, -14, 10],
  [1, -13, -33, 13],
  [3, -5, -52, 15],
  [5, 12, -60, 16],
  [6, 29, -53, 14.5],
  [6, 37, -37, 11],
]

/** Altura del punto más bajo de la figura; el suelo está en 0. */
export function lowestPoint(pose: Pose3d): number {
  const { bones } = solvePose3d(pose)
  let low = Infinity
  const touch = (
    { position, rotation }: { position: Vec3; rotation: Quat },
    [x, y, z, radius]: Contact,
  ) => {
    low = Math.min(low, add(position, rotate([x, y, z], rotation))[1] - radius)
  }
  // Los contactos del perfil: su X es nuestra Z y su Y va hacia abajo.
  for (const [id, x, y, radius] of CONTACTS.side) {
    if (id !== 'head' && id in bones) {
      touch(bones[id as Bone3d], [0, -y, x, radius])
    }
  }
  for (const [x, y, z, radius] of HEAD) {
    touch(bones.head, [
      x * HEAD_SIZE,
      y * HEAD_SIZE,
      z * HEAD_SIZE,
      radius * HEAD_SIZE,
    ])
  }
  for (const side of SIDES) {
    const foot = bones[`foot${side}`]
    const bent = around([1, 0, 0], 0 - (pose.toes?.[side] ?? 0))
    touch(
      {
        position: add(foot.position, rotate(TOE_JOINT, foot.rotation)),
        rotation: multiply(foot.rotation, bent),
      },
      TOES,
    )
  }
  const { pelvis } = bones
  const tail = {
    position: add(pelvis.position, rotate(TAIL_BASE, pelvis.rotation)),
    rotation: multiply(pelvis.rotation, tailTurn(pose.tail, 1)),
  }
  for (const contact of TAIL) touch(tail, contact)
  return low
}

/**
 * Problemas de la parte 3D de un clip, en cualquier punto del ciclo. Sin parte
 * 3D no hay nada que revisar.
 */
export function depthIssues(clip: WolfAnimationClip): string[] {
  const { depth } = clip
  if (!depth) return []
  if (depth.kind === 'own') {
    const times = depth.stances.map((stance) => stance.at)
    if (times.length === 0) return ['no tiene posturas']
    if (
      times[0] !== 0 ||
      times.some(
        (at, index) => at > 1 || (index > 0 && at <= times[index - 1]!),
      )
    ) {
      return ['las posturas deben empezar en 0 y crecer hasta 1']
    }
  }

  const issues = new Set<string>()
  for (let step = 0; step <= SAMPLES; step += 1) {
    const { pose } = sampleDepth(clip, step / SAMPLES)!
    const { bones, misses } = solvePose3d(pose)
    for (const [limb, miss] of Object.entries(misses)) {
      if (!(miss <= REACH)) issues.add(`${limb} no llega a su apoyo`)
    }
    if (!(lowestPoint(pose) >= -SINK))
      issues.add('la figura atraviesa el suelo')
    for (const side of SIDES) {
      const joints = [
        ['knee', 'thigh', 'shin', 'foot'],
        ['elbow', 'upperArm', 'forearm', 'paw'],
      ] as const
      for (const [joint, a, b, c] of joints) {
        const angle = bending(
          bones[`${a}${side}`].position,
          bones[`${b}${side}`].position,
          bones[`${c}${side}`].position,
        )
        if (angle > JOINT_LIMITS.side[`${joint}${side}`]![1] + 0.5) {
          issues.add(`${joint}${side} fuera de límites`)
        }
      }
    }
  }
  return [...issues]
}
