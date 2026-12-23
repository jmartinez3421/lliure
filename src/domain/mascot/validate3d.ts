import { BACKDROP, isBackdrop, sampleDepth } from './depth'
import {
  FINGER_JOINT,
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
  type BonePose,
  type Pose3d,
  type Quat,
  type Solved3d,
  type Vec3,
} from './pose3d'
import { CONTACTS, JOINT_LIMITS, STAGE } from './skeleton'
import type { WolfAnimationClip } from './types'

const SAMPLES = 40
/** Lo que una mano o un pie puede quedarse corto sin que se note. */
const REACH = 1.5
/** Altura de la muñeca con la palma en el suelo. */
const PALM = 9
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

/** Un hocico que roza la pared no molesta; uno que la cruza, sí. */
const BRUSH = 3

/** Cuánto se mete la cabeza en una pared del ejercicio. */
function throughWall(
  { scene = [], view }: WolfAnimationClip,
  { position, rotation }: BonePose,
): number {
  let deepest = 0
  const skull = HEAD.map(([x, y, z, radius]) => ({
    z: add(
      position,
      rotate([x * HEAD_SIZE, y * HEAD_SIZE, z * HEAD_SIZE], rotation),
    )[2],
    radius: radius * HEAD_SIZE,
  }))
  if (view === 'front') {
    if (!scene.some(isBackdrop)) return 0
    return Math.max(...skull.map(({ z, radius }) => BACKDROP - z + radius))
  }
  for (const prop of scene) {
    if (prop.kind !== 'wall') continue
    const face = prop.x - STAGE / 2
    const side = prop.facing === 'left' ? 1 : -1
    for (const { z, radius } of skull) {
      deepest = Math.max(deepest, (z - face) * side + radius)
    }
  }
  return deepest
}

/** El cráneo, en reposo: centro y radios. */
const SKULL = { at: [0, 41, 0], radius: [41, 35, 36] } as const
/** La mano puede hundirse un poco en el pelo. */
const FUR = 0.92

/** Lo que lleva la mano, desde la muñeca: centro y radio de cada bulto. */
const HELD: Readonly<Record<string, readonly Contact[]>> = {
  dumbbell: [
    [0, -8, 18, 10],
    [0, -8, -18, 10],
  ],
  kettlebell: [[0, -31, 0, 14]],
}

/** Si la mano, o la pesa que sujeta, está dentro de la cabeza. */
function insideHead(
  { scene = [] }: WolfAnimationClip,
  { head, ...bones }: Solved3d['bones'],
  side: (typeof SIDES)[number],
): boolean {
  const paw = bones[`paw${side}`]
  const [qx, qy, qz, qw] = head.rotation
  const back: Quat = [0 - qx, 0 - qy, 0 - qz, qw]
  const held = scene.flatMap((prop) =>
    'side' in prop && prop.side === side ? (HELD[prop.kind] ?? []) : [],
  )
  return [[...FINGER_JOINT, 0] as Contact, ...held].some(([x, y, z, bulk]) => {
    const world = add(paw.position, rotate([x, y, z], paw.rotation))
    const local = rotate(subtract(world, head.position), back)
    const depth = local.map(
      (value, axis) =>
        (value - SKULL.at[axis]! * HEAD_SIZE) /
        (SKULL.radius[axis]! * HEAD_SIZE + bulk),
    )
    return Math.hypot(...depth) < FUR
  })
}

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
  // Sin fotogramas no hay nada que calcular: ya lo avisa `clipIssues`.
  if (depth.kind !== 'own' && clip.keyframes.length === 0) return []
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
  if (depth.kind === 'own') {
    // Entre dos referencias no se puede interpolar: habría un salto.
    for (const [name, limb] of [
      ['arms', 'arm'],
      ['legs', 'leg'],
    ] as const) {
      for (const side of SIDES) {
        const uses = depth.stances.map((stance) => stance[name][side].on)
        if (uses.some((on) => on !== uses[0])) {
          issues.add(`${limb}${side} cambia de referencia entre posturas`)
        }
      }
    }
  }
  for (let step = 0; step <= SAMPLES; step += 1) {
    const { pose } = sampleDepth(clip, step / SAMPLES)!
    const { bones, misses } = solvePose3d(pose)
    for (const [limb, miss] of Object.entries(misses)) {
      if (!(miss <= REACH)) issues.add(`${limb} no llega a su apoyo`)
    }
    if (!(lowestPoint(pose) >= -SINK))
      issues.add('la figura atraviesa el suelo')
    for (const side of SIDES) {
      if (insideHead(clip, bones, side)) {
        issues.add(`arm${side} se mete en la cabeza`)
      }
      const planted = clip.rig?.palms?.[side]?.startsWith('floor')
      if (planted && bones[`paw${side}`].position[1] > PALM + SINK) {
        issues.add(`arm${side} no apoya la mano`)
      }
    }
    if (throughWall(clip, bones.head) > BRUSH) {
      issues.add('la cabeza atraviesa la pared')
    }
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
