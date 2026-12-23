import type {
  HighlightJoint,
  JointAngles,
  JointName,
  SceneProp,
  WolfView,
} from '@/domain/mascot/types'
import {
  locate,
  solveSkeleton,
  type BoneId,
  type Skeleton,
} from '@/domain/mascot/skeleton'

/** Extremos de una banda en la pose actual. */
export function bandEnds(
  prop: Extract<SceneProp, { kind: 'band' }>,
  skeleton: Skeleton,
): { x1: number; y1: number; x2: number; y2: number } {
  const from = locate(prop.from, skeleton)
  const to = locate(prop.to, skeleton)
  return { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
}

/** Ángulo que guarda el escorzo de cada hueso. */
const LENGTHS: Partial<Record<BoneId, JointName>> = {
  upperArmL: 'upperArmLenL',
  upperArmR: 'upperArmLenR',
  forearmL: 'forearmLenL',
  forearmR: 'forearmLenR',
  thighL: 'thighLenL',
  thighR: 'thighLenR',
  shinL: 'shinLenL',
  shinR: 'shinLenR',
}

const round = (value: number) => Math.round(value * 100) / 100

/** Atributo `transform`: el pecho respira, los dedos se cierran y hay escorzo. */
export function boneTransform(
  bone: BoneId,
  { bones }: Skeleton,
  joints: JointAngles,
): string {
  const { breath } = joints
  const { x, y, rot } = bones[bone]
  const base = `translate(${round(x)} ${round(y)}) rotate(${round(rot)})`
  const scaled = (sx: number, sy: number) =>
    sx === 1 && sy === 1 ? base : `${base} scale(${round(sx)} ${round(sy)})`
  if (bone === 'chest') return scaled(1 + breath * 0.1, 1 + breath * 0.05)
  if (bone === 'fingersL' || bone === 'fingersR') {
    const grip = bone === 'fingersL' ? joints.gripL : joints.gripR
    return grip > 0
      ? scaled(1, 1 - grip * 0.75)
      : scaled(1 - grip * 0.35, 1 - grip * 0.3)
  }
  const length = LENGTHS[bone]
  return length ? scaled(1, joints[length]) : base
}

/** La sombra sigue el ancho de la figura. */
export function shadowOf({ bounds }: Skeleton): { cx: number; rx: number } {
  return {
    cx: round((bounds.left + bounds.right) / 2),
    rx: round(Math.max(30, (bounds.right - bounds.left) / 2)),
  }
}

/**
 * Coloca un dibujo ya montado en otra pose, tocando solo atributos. Evita
 * renderizar React a 60 fotogramas por segundo.
 */
export function applyPose(
  svg: SVGSVGElement,
  joints: JointAngles,
  view: WolfView,
  scene: readonly SceneProp[] = [],
): void {
  const skeleton = solveSkeleton(joints, view)
  for (const element of svg.querySelectorAll<SVGElement>('[data-bone]')) {
    const bone = element.dataset.bone as BoneId
    element.setAttribute('transform', boneTransform(bone, skeleton, joints))
  }
  for (const element of svg.querySelectorAll<SVGElement>('[data-highlight]')) {
    const [joint, index] = element.dataset.highlight!.split(':')
    const point = skeleton.highlights[joint as HighlightJoint][Number(index)]
    if (!point) continue
    element.setAttribute('cx', String(round(point.x)))
    element.setAttribute('cy', String(round(point.y)))
  }
  for (const element of svg.querySelectorAll<SVGElement>('[data-band]')) {
    const prop = scene[Number(element.dataset.band)]
    if (prop?.kind !== 'band') continue
    for (const [name, value] of Object.entries(bandEnds(prop, skeleton))) {
      element.setAttribute(name, String(round(value)))
    }
  }
  const shadow = svg.querySelector('[data-shadow]')
  if (shadow) {
    const { cx, rx } = shadowOf(skeleton)
    shadow.setAttribute('cx', String(cx))
    shadow.setAttribute('rx', String(rx))
  }
}
