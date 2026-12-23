import type { HighlightJoint, JointAngles, WolfView } from './pose-types'
import { solveSkeleton, type BoneId, type Skeleton } from './skeleton'

const round = (value: number) => Math.round(value * 100) / 100

/** Atributo `transform` de un hueso; el pecho se ensancha al respirar. */
export function boneTransform(
  bone: BoneId,
  { bones }: Skeleton,
  { breath }: JointAngles,
): string {
  const { x, y, rot } = bones[bone]
  const base = `translate(${round(x)} ${round(y)}) rotate(${round(rot)})`
  return bone === 'chest' && breath > 0
    ? `${base} scale(${round(1 + breath * 0.1)} ${round(1 + breath * 0.05)})`
    : base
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
  const shadow = svg.querySelector('[data-shadow]')
  if (shadow) {
    const { cx, rx } = shadowOf(skeleton)
    shadow.setAttribute('cx', String(cx))
    shadow.setAttribute('rx', String(rx))
  }
}
