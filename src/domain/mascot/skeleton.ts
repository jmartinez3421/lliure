import type {
  BoneName,
  HighlightJoint,
  JointAngles,
  JointName,
  Side,
  Target,
  WolfRigging,
  WolfView,
} from './types'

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
  tailRot: [-150, 120],
  // Hasta -100: brazo que se abre hacia atrás al girar el tronco.
  shoulderL: [-100, 190],
  shoulderR: [-100, 190],
  elbowL: [-5, 155],
  elbowR: [-5, 155],
  wristL: [-100, 100],
  wristR: [-100, 100],
  hipL: [-40, 135],
  hipR: [-40, 135],
  kneeL: [-5, 165],
  kneeR: [-5, 165],
  ankleL: [-70, 45],
  ankleR: [-70, 45],
  toeL: [-30, 75],
  toeR: [-30, 75],
  breath: [0, 1],
  gripL: [-1, 1],
  gripR: [-1, 1],
  headTurn: [0, 0],
  torsoTurn: [0, 0],
  upperArmLenL: [0.2, 1],
  upperArmLenR: [0.2, 1],
  forearmLenL: [0.2, 1],
  forearmLenR: [0.2, 1],
  thighLenL: [0.2, 1],
  thighLenR: [0.2, 1],
  shinLenL: [0.2, 1],
  shinLenR: [0.2, 1],
  lift: [0, 140],
  shift: [-120, 120],
}

export const JOINT_LIMITS: Readonly<Record<WolfView, JointLimits>> = {
  side: SIDE_LIMITS,
  front: {
    ...SIDE_LIMITS,
    // Un codo o una rodilla negativos doblan hacia fuera.
    elbowL: [-155, 155],
    elbowR: [-155, 155],
    kneeL: [-155, 165],
    kneeR: [-155, 165],
    hipL: [-45, 135],
    hipR: [-45, 135],
    headTurn: [-1, 1],
    torsoTurn: [-1, 1],
  },
}

export type BoneId = BoneName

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
      ['toeL', 5, 1, 6],
      ['toeR', 5, 1, 6],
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

/** Signo de cada giro en pantalla, para que «positivo» signifique flexión. */
const SIGNS = {
  side: {
    outer: { L: -1, R: -1 },
    kneeSign: { L: 1, R: 1 },
    elbowSign: { L: -1, R: -1 },
  },
  front: {
    outer: { L: -1, R: 1 },
    kneeSign: { L: 1, R: -1 },
    elbowSign: { L: 1, R: -1 },
  },
} as const

/** Cinemática directa: de ángulos a posiciones absolutas. */
export function solveSkeleton(
  joints: JointAngles,
  view: WolfView,
  /** Huesos que no cuentan para `bounds`. */
  ignore?: ReadonlySet<BoneName>,
): Skeleton {
  const layout = LAYOUT[view]
  const front = view === 'front'
  const { outer, kneeSign, elbowSign } = SIGNS[view]
  const side = { L: 1, R: -1 } as const
  const turn = front ? joints.torsoTurn : 0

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
      side[key] * layout.shoulder * (1 - Math.abs(turn) * 0.35) + turn * 9,
      -BONE.chest + 12,
      outer[key] * joints[`shoulder${key}`],
    )
    const fore = attach(
      upper,
      0,
      BONE.upperArm * joints[`upperArmLen${key}`],
      elbowSign[key] * joints[`elbow${key}`],
    )
    const paw = attach(
      fore,
      0,
      BONE.forearm * joints[`forearmLen${key}`],
      elbowSign[key] * joints[`wrist${key}`],
    )
    return { upper, fore, paw, fingers: attach(paw, 0, 9, 0) }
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
      BONE.thigh * joints[`thighLen${key}`],
      kneeSign[key] * joints[`knee${key}`],
    )
    const foot = attach(
      shin,
      0,
      BONE.shin * joints[`shinLen${key}`],
      outer[key] * joints[`ankle${key}`],
    )
    const toe = attach(foot, 17, 6, -joints[`toe${key}`])
    return { thigh, shin, foot, toe }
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
    mask: attach(head, front ? joints.headTurn * 3 : 0, 0, 0),
    face: attach(head, front ? joints.headTurn * 15 : 0, 0, 0),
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
    fingersL: armL.fingers,
    upperArmR: armR.upper,
    forearmR: armR.fore,
    pawR: armR.paw,
    fingersR: armR.fingers,
    thighL: legL.thigh,
    shinL: legL.shin,
    footL: legL.foot,
    toeL: legL.toe,
    thighR: legR.thigh,
    shinR: legR.shin,
    footR: legR.foot,
    toeR: legR.toe,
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
    if (ignore?.has(id)) continue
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
  toeL: 0,
  toeR: 0,
  gripL: 0,
  gripR: 0,
  headTurn: 0,
  torsoTurn: 0,
  upperArmLenL: 1,
  upperArmLenR: 1,
  forearmLenL: 1,
  forearmLenR: 1,
  thighLenL: 1,
  thighLenR: 1,
  shinLenL: 1,
  shinLenR: 1,
  lift: 0,
  shift: 0,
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

export function locate(target: Target, skeleton: Skeleton): Point {
  if ('bone' in target) {
    return project(skeleton.bones[target.bone], target.x, target.y)
  }
  return { x: target[0], y: target[1] }
}

/** Lleva un ángulo al giro equivalente entre -100 y 260. */
function wrap(angle: number): number {
  const turn = (((angle + 100) % 360) + 360) % 360
  return turn - 100
}

const DEGREES = 180 / Math.PI

/**
 * Cinemática inversa de dos huesos: giro del primero (absoluto) y flexión del
 * segundo para que el extremo llegue al punto. Si no alcanza, se estira hacia él.
 */
function reach(
  from: Point,
  to: Point,
  first: number,
  second: number,
  bend: number,
): { rot: number; flex: number } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  const cos = (distance ** 2 - first ** 2 - second ** 2) / (2 * first * second)
  const flex = Math.acos(Math.min(1, Math.max(-1, cos)))
  const offset = Math.atan2(
    second * Math.sin(bend * flex),
    first + second * Math.cos(flex),
  )
  return {
    rot: (Math.atan2(-dx, dy) - offset) * DEGREES,
    flex: flex * DEGREES,
  }
}

const SIDES = ['L', 'R'] as const
/** Inclinación del pie de puntillas. */
const TIPTOE = 38
const PALMS = { floor: -90, 'floor-back': 90, wall: 180 } as const

/** Aplica los apoyos de un clip a una pose. */
export function resolveRig(
  pose: JointAngles,
  view: WolfView,
  rig: WolfRigging,
): JointAngles {
  const joints = { ...pose } as Record<JointName, number>
  const { outer, kneeSign, elbowSign } = SIGNS[view]
  const absolute = (key: Side) =>
    joints.pelvisRot +
    outer[key] * joints[`hip${key}`] +
    kneeSign[key] * joints[`knee${key}`]
  const flatten = (key: Side) => {
    joints[`ankle${key}`] = -absolute(key) * outer[key]
  }
  const rise = (key: Side) => {
    joints[`ankle${key}`] = (TIPTOE - absolute(key)) * outer[key]
    joints[`toe${key}`] = TIPTOE
  }
  const settleFoot = (key: Side) => {
    if (rig.flat?.includes(key)) flatten(key)
    if (rig.tiptoe?.includes(key)) rise(key)
  }
  for (const key of SIDES) settleFoot(key)

  // El cuerpo se coloca con los apoyos propios; los miembros que buscan un
  // punto se ajustan después.
  const free = new Set<BoneName>()
  for (const key of SIDES) {
    if (rig.hands?.[key]) free.add(`forearm${key}`).add(`paw${key}`)
    if (rig.feet?.[key]) {
      free.add(`shin${key}`).add(`foot${key}`).add(`toe${key}`)
    }
  }
  const { anchor } = rig
  const placed = solveSkeleton(joints, view, free)
  joints.pelvisX += anchor.x + joints.shift - placed.bones[anchor.bone].x
  joints.pelvisY +=
    (anchor.y === undefined
      ? GROUND_Y - placed.bounds.bottom
      : anchor.y - placed.bones[anchor.bone].y) - joints.lift

  for (const key of SIDES) {
    const target = rig.feet?.[key]
    if (!target) continue
    const skeleton = solveSkeleton(joints, view)
    const { rot, flex } = reach(
      skeleton.bones[`thigh${key}`],
      locate(target, skeleton),
      BONE.thigh * joints[`thighLen${key}`],
      BONE.shin * joints[`shinLen${key}`],
      kneeSign[key],
    )
    joints[`hip${key}`] = wrap((rot - joints.pelvisRot) * outer[key])
    joints[`knee${key}`] = flex
    settleFoot(key)
  }

  for (const key of SIDES) {
    const target = rig.hands?.[key]
    const chestRot = joints.pelvisRot + joints.spineRot + joints.chestRot
    if (target) {
      const skeleton = solveSkeleton(joints, view)
      const flip = rig.flipElbow?.includes(key) ? -1 : 1
      const { rot, flex } = reach(
        skeleton.bones[`upperArm${key}`],
        locate(target, skeleton),
        BONE.upperArm * joints[`upperArmLen${key}`],
        BONE.forearm * joints[`forearmLen${key}`],
        elbowSign[key] * flip,
      )
      joints[`shoulder${key}`] = wrap((rot - chestRot) * outer[key])
      joints[`elbow${key}`] = flex * flip
    }
    const palm = rig.palms?.[key]
    if (palm) {
      const forearm =
        chestRot +
        outer[key] * joints[`shoulder${key}`] +
        elbowSign[key] * joints[`elbow${key}`]
      const wanted = PALMS[palm]
      joints[`wrist${key}`] =
        (((((wanted - forearm) * elbowSign[key] + 180) % 360) + 360) % 360) -
        180
    }
  }
  return joints
}
