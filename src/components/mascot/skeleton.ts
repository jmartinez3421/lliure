import type {
  HighlightJoint,
  JointAngles,
  JointName,
  WolfView,
} from './pose-types'

/** Escenario de 400 × 400. */
export const STAGE = 400
export const GROUND_Y = 362

/** Medidas de los huesos en unidades del escenario. */
export const BONE = {
  spine: 40,
  chest: 44,
  neck: 11,
  upperArm: 46,
  forearm: 44,
  thigh: 58,
  shin: 54,
  sole: 13,
} as const

/** Límites anatómicos (grados). Un clip fuera de ellos no se publica. */
type JointLimits = Readonly<
  Partial<Record<JointName, readonly [number, number]>>
>

const SIDE_LIMITS: JointLimits = {
  pelvisRot: [-180, 180],
  spineRot: [-40, 70],
  chestRot: [-40, 50],
  neckRot: [-60, 60],
  headRot: [-50, 50],
  earLRot: [-60, 60],
  earRRot: [-60, 60],
  tailRot: [-90, 120],
  shoulderL: [-70, 190],
  shoulderR: [-70, 190],
  elbowL: [-5, 155],
  elbowR: [-5, 155],
  wristL: [-90, 90],
  wristR: [-90, 90],
  hipL: [-40, 135],
  hipR: [-40, 135],
  kneeL: [-5, 165],
  kneeR: [-5, 165],
  ankleL: [-60, 45],
  ankleR: [-60, 45],
  breath: [0, 1],
}

export const JOINT_LIMITS: Readonly<Record<WolfView, JointLimits>> = {
  side: SIDE_LIMITS,
  // De frente, un codo negativo lleva el antebrazo hacia fuera (saludar).
  front: { ...SIDE_LIMITS, elbowL: [-155, 155], elbowR: [-155, 155] },
}

export const BONE_IDS = [
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'earL',
  'earR',
  'tail',
  'upperArmL',
  'forearmL',
  'pawL',
  'upperArmR',
  'forearmR',
  'pawR',
  'thighL',
  'shinL',
  'footL',
  'thighR',
  'shinR',
  'footR',
] as const

export type BoneId = (typeof BONE_IDS)[number]

/** Posición y giro absolutos (grados, sentido horario en pantalla). */
export type BoneTransform = { x: number; y: number; rot: number }

export type Point = { x: number; y: number }

export type Skeleton = {
  bones: Record<BoneId, BoneTransform>
  highlights: Record<HighlightJoint, Point[]>
  bounds: { left: number; right: number; top: number; bottom: number }
}

/** Punto local de un hueso en coordenadas del escenario. */
function project(bone: BoneTransform, x: number, y: number): Point {
  const angle = (bone.rot * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return { x: bone.x + x * cos - y * sin, y: bone.y + x * sin + y * cos }
}

function attach(
  parent: BoneTransform,
  x: number,
  y: number,
  rot: number,
): BoneTransform {
  return { ...project(parent, x, y), rot: parent.rot + rot }
}

/** Separación lateral de las articulaciones en cada vista. */
const LAYOUT = {
  side: { hip: 0, shoulder: 0, ear: 13, tailX: -18 },
  front: { hip: 14, shoulder: 27, ear: 25, tailX: 0 },
} as const

/**
 * Círculos [hueso, x, y, radio] que tocan el suelo o marcan la silueta. Sirven
 * para apoyar la figura y para saber cuánto ocupa.
 */
const CONTACTS: Record<WolfView, readonly [BoneId, number, number, number][]> =
  {
    side: [
      ['pelvis', -2, -2, 23],
      ['spine', -2, -20, 21],
      ['chest', -1, -20, 26],
      ['head', 2, -36, 33],
      ['head', 52, -28, 9],
      ['forearmL', 0, 0, 10],
      ['forearmR', 0, 0, 10],
      ['pawL', 0, 8, 9],
      ['pawR', 0, 8, 9],
      ['shinL', 0, 0, 12],
      ['shinR', 0, 0, 12],
      ['footL', -6, 5, 8],
      ['footR', -6, 5, 8],
      ['footL', 22, 6, 7],
      ['footR', 22, 6, 7],
    ],
    front: [
      ['pelvis', 0, 0, 24],
      ['chest', 0, -20, 30],
      ['head', 0, -38, 40],
      ['forearmL', 0, 0, 10],
      ['forearmR', 0, 0, 10],
      ['pawL', 0, 8, 9],
      ['pawR', 0, 8, 9],
      ['shinL', 0, 0, 12],
      ['shinR', 0, 0, 12],
      ['footL', 0, 3, 10],
      ['footR', 0, 3, 10],
    ],
  }

/** Cinemática directa: de ángulos a posiciones absolutas. */
export function solveSkeleton(joints: JointAngles, view: WolfView): Skeleton {
  const layout = LAYOUT[view]
  const front = view === 'front'
  // Signo de cada giro en pantalla, para que «positivo» signifique flexión.
  const outer = { L: -1, R: front ? 1 : -1 } as const
  const kneeSign = { L: 1, R: front ? -1 : 1 } as const
  const elbowSign = { L: front ? 1 : -1, R: -1 } as const
  const side = { L: 1, R: -1 } as const

  const pelvis: BoneTransform = {
    x: joints.pelvisX,
    y: joints.pelvisY,
    rot: joints.pelvisRot,
  }
  const spine = attach(pelvis, 0, -8, joints.spineRot)
  const chest = attach(spine, 0, -BONE.spine, joints.chestRot)
  const neck = attach(chest, front ? 0 : 3, -BONE.chest, joints.neckRot)
  const head = attach(neck, 0, -BONE.neck, joints.headRot)
  const tail = attach(pelvis, layout.tailX, -2, joints.tailRot)

  const arm = (key: 'L' | 'R') => {
    const upper = attach(
      chest,
      side[key] * layout.shoulder,
      -BONE.chest + 12,
      outer[key] * joints[`shoulder${key}`],
    )
    const fore = attach(
      upper,
      0,
      BONE.upperArm,
      elbowSign[key] * joints[`elbow${key}`],
    )
    const paw = attach(
      fore,
      0,
      BONE.forearm,
      elbowSign[key] * joints[`wrist${key}`],
    )
    return { upper, fore, paw }
  }
  const leg = (key: 'L' | 'R') => {
    const thigh = attach(
      pelvis,
      side[key] * layout.hip,
      6,
      outer[key] * joints[`hip${key}`],
    )
    const shin = attach(
      thigh,
      0,
      BONE.thigh,
      kneeSign[key] * joints[`knee${key}`],
    )
    const foot = attach(shin, 0, BONE.shin, outer[key] * joints[`ankle${key}`])
    return { thigh, shin, foot }
  }
  const armL = arm('L')
  const armR = arm('R')
  const legL = leg('L')
  const legR = leg('R')

  const bones: Record<BoneId, BoneTransform> = {
    pelvis,
    spine,
    chest,
    neck,
    head,
    earL: attach(
      head,
      front ? layout.ear : layout.ear - 4,
      -64,
      joints.earLRot,
    ),
    earR: attach(
      head,
      front ? -layout.ear : -layout.ear + 2,
      -62,
      front ? -joints.earRRot : joints.earRRot,
    ),
    tail,
    upperArmL: armL.upper,
    forearmL: armL.fore,
    pawL: armL.paw,
    upperArmR: armR.upper,
    forearmR: armR.fore,
    pawR: armR.paw,
    thighL: legL.thigh,
    shinL: legL.shin,
    footL: legL.foot,
    thighR: legR.thigh,
    shinR: legR.shin,
    footR: legR.foot,
  }

  const at = ({ x, y }: BoneTransform): Point => ({ x, y })
  const highlights: Record<HighlightJoint, Point[]> = {
    neck: [at(neck)],
    shoulders: [at(armL.upper), at(armR.upper)],
    thoracic: [project(chest, front ? 0 : -8, -16)],
    lumbar: [project(spine, front ? 0 : -8, -12)],
    hips: [at(legL.thigh), at(legR.thigh)],
    knees: [at(legL.shin), at(legR.shin)],
    ankles: [at(legL.foot), at(legR.foot)],
    wrists: [at(armL.paw), at(armR.paw)],
  }

  const bounds = {
    left: Infinity,
    right: -Infinity,
    top: Infinity,
    bottom: -Infinity,
  }
  for (const [id, x, y, radius] of CONTACTS[view]) {
    const point = project(bones[id], x, y)
    bounds.left = Math.min(bounds.left, point.x - radius)
    bounds.right = Math.max(bounds.right, point.x + radius)
    bounds.top = Math.min(bounds.top, point.y - radius)
    bounds.bottom = Math.max(bounds.bottom, point.y + radius)
  }

  return { bones, highlights, bounds }
}

/** Todo a cero, en el centro del escenario. */
export const ZERO_POSE: JointAngles = {
  pelvisX: STAGE / 2,
  pelvisY: GROUND_Y - BONE.sole - BONE.shin - BONE.thigh - 6,
  pelvisRot: 0,
  spineRot: 0,
  chestRot: 0,
  neckRot: 0,
  headRot: 0,
  earLRot: 0,
  earRRot: 0,
  tailRot: 0,
  shoulderL: 0,
  elbowL: 0,
  wristL: 0,
  shoulderR: 0,
  elbowR: 0,
  wristR: 0,
  hipL: 0,
  kneeL: 0,
  ankleL: 0,
  hipR: 0,
  kneeR: 0,
  ankleR: 0,
  breath: 0,
}

/** Completa una pose y ajusta su altura para que descanse en el suelo. */
export function grounded(
  joints: Partial<JointAngles>,
  view: WolfView,
  base: JointAngles = ZERO_POSE,
): JointAngles {
  const pose = { ...base, ...joints }
  const { bounds } = solveSkeleton(pose, view)
  return { ...pose, pelvisY: pose.pelvisY + GROUND_Y - bounds.bottom }
}
