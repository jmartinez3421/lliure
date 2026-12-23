import { sampleDepth } from './depth'
import {
  SIDES,
  add,
  length,
  rotate,
  solvePose3d,
  subtract,
  type Bone3d,
  type Solved3d,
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

/** Altura del punto más bajo de la figura. */
function lowest({ bones }: Solved3d): number {
  let low = Infinity
  // Los contactos del perfil: su X es nuestra Z y su Y va hacia abajo.
  for (const [id, x, y, radius] of CONTACTS.side) {
    // Los dedos son parte del pie en 3D.
    if (!(id in bones)) continue
    const bone = bones[id as Bone3d]
    const point = add(bone.position, rotate([0, -y, x], bone.rotation))
    low = Math.min(low, point[1] - radius)
  }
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
    const solved = solvePose3d(pose)
    const { bones, misses } = solved
    for (const [limb, miss] of Object.entries(misses)) {
      if (!(miss <= REACH)) issues.add(`${limb} no llega a su apoyo`)
    }
    if (!(lowest(solved) >= -SINK)) issues.add('la figura atraviesa el suelo')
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
