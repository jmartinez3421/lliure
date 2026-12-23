import type { BodyRegion } from '../shared/taxonomy'
import { sampleClip } from './interpolate'
import { GROUND_Y, JOINT_LIMITS, STAGE, solveSkeleton } from './skeleton'
import type { HighlightJoint, JointName, WolfAnimationClip } from './types'

/** Articulaciones que representan cada región del catálogo. */
export const REGION_JOINTS: Record<BodyRegion, readonly HighlightJoint[]> = {
  'ankle-foot': ['ankles'],
  knee: ['knees'],
  'hip-adductors': ['hips'],
  'thoracic-spine': ['thoracic', 'lumbar'],
  'shoulder-scapula': ['shoulders'],
  'wrist-elbow': ['wrists'],
  neck: ['neck'],
  'full-body': ['thoracic', 'lumbar', 'hips', 'shoulders'],
}

const SAMPLES = 40
/** Margen por redondeo y por apoyos blandos (rulo, esterilla). */
const TOLERANCE = 4

/**
 * Problemas de un clip: tiempos, ángulos imposibles en cualquier punto del
 * ciclo, figura fuera del escenario o bajo el suelo y zonas sin marcar.
 */
export function clipIssues(
  clip: WolfAnimationClip,
  regions?: readonly BodyRegion[],
): string[] {
  const issues = new Set<string>()
  const times = clip.keyframes.map((frame) => frame.at)
  if (times.length === 0) return ['no tiene fotogramas']
  if (
    times[0] !== 0 ||
    times.some((at, index) => at > 1 || (index > 0 && at <= times[index - 1]!))
  ) {
    issues.add('los fotogramas deben empezar en 0 y crecer hasta 1')
  }
  if (!(clip.cycleDurationMs >= 400)) issues.add('el ciclo es demasiado corto')

  if (regions) {
    if (clip.highlightJoints.length === 0) {
      issues.add('no destaca ninguna articulación')
    } else if (
      !regions.some((region) =>
        REGION_JOINTS[region].some((joint) =>
          clip.highlightJoints.includes(joint),
        ),
      )
    ) {
      issues.add('las articulaciones destacadas no son las del ejercicio')
    }
  }

  const limits = Object.entries(JOINT_LIMITS[clip.view]) as [
    JointName,
    readonly [number, number],
  ][]
  // Un encuadre más amplio que el escenario deja sitio por arriba.
  const [, cy, size] = clip.camera ?? [0, STAGE / 2, STAGE]
  const ceiling = size > STAGE ? cy - size / 2 : 0

  for (let step = 0; step <= SAMPLES; step += 1) {
    const at = step / SAMPLES
    const { joints } = sampleClip({ ...clip, loop: false }, at)
    for (const [name, [min, max]] of limits) {
      const value = joints[name]
      if (!(value >= min - 0.5 && value <= max + 0.5)) {
        issues.add(`${name} fuera de límites`)
      }
    }
    const { bounds, bones } = solveSkeleton(joints, clip.view)
    const ears = Math.min(
      ...(['earL', 'earR'] as const).map(
        (ear) => bones[ear].y - 36 * Math.cos((bones[ear].rot * Math.PI) / 180),
      ),
    )
    if (
      ears < ceiling - TOLERANCE ||
      bounds.left < -TOLERANCE ||
      bounds.right > STAGE + TOLERANCE ||
      bounds.top < -TOLERANCE
    ) {
      issues.add('la figura se sale del escenario')
    }
    if (bounds.bottom > GROUND_Y + TOLERANCE) {
      issues.add('la figura atraviesa el suelo')
    }
  }
  return [...issues]
}
