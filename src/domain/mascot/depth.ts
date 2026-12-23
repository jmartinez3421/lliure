import { framesAt, sampleClip } from './interpolate'
import {
  HIP,
  OUT,
  SHOULDER,
  X,
  Y,
  Z,
  across,
  between,
  cross,
  add,
  around,
  fromAxes,
  fromTurn,
  length,
  multiply,
  pointing,
  rotate,
  solvePose3d,
  subtract,
  unit,
  type LimbPose,
  type Pose3d,
  type Quat,
  type Turn,
  type Vec3,
} from './pose3d'
import { GROUND_Y, STAGE, solveSkeleton, type BoneId } from './skeleton'
import type {
  SceneProp,
  Side,
  WolfAnimationClip,
  WolfExpression,
} from './types'

/** Desde dónde se mira: grados, altura del centro y lo que abarca. */
export type Camera3d = {
  readonly azimuth: number
  readonly polar: number
  readonly focus: number
  readonly size: number
  /** Hacia dónde mira en Z: en un primer plano, donde está la zona. */
  readonly ahead?: number
}

/** Una mano o un pie fuera de donde lo deja el dibujo. */
export type Placed = {
  /** En el escenario o, con `on`, respecto a ese hueso y girando con él. */
  readonly to: Vec3
  readonly on?: 'pelvis' | 'spine' | 'chest' | 'head' | 'pawL' | 'pawR'
  readonly bend?: Vec3
  /** Giro de la mano (0 cuelga, 180 dedos arriba); si falta, sigue al hueso. */
  readonly tilt?: number
  /** La mano sigue la línea del brazo, sin girar sobre sí al apuntar arriba. */
  readonly aligned?: boolean
  /** Codo estirado: `to` marca solo la dirección. */
  readonly straight?: boolean
}

type PerSide<T> = { readonly L?: T; readonly R?: T }
/** Giro de las manos sobre el antebrazo. */
export type HandTurn = {
  /** Grados: a 180 se ve la otra cara. */
  readonly roll?: PerSide<number>
  /** Muñeca doblada, en grados: hacia el dorso y hacia fuera. */
  readonly bent?: PerSide<readonly [back: number, out: number]>
  /** Hacia dónde mira la palma. */
  readonly palms?: PerSide<{
    readonly to: Vec3
    readonly on?: Placed['on']
    /** De 0 (como caiga) a 1 (del todo). */
    readonly much?: number
  }>
}

export type LimbKey = Placed & {
  readonly bend: Vec3
  /** Pie plano, palma en el suelo o (por defecto) lo que siga al miembro. */
  readonly end?: 'flat' | 'follow' | 'palm'
  /** Con el pie `flat`, lo que cae la punta, en grados. */
  readonly pitch?: number
  /** Hacia dónde apuntan los dedos, en grados: 0 es hacia delante. */
  readonly yaw?: number
}

/** Postura escrita en 3D. */
export type Stance = HandTurn & {
  readonly at: number
  readonly pelvis: Vec3
  readonly turn: Turn
  readonly spine?: Turn
  readonly chest?: Turn
  readonly neck?: Turn
  readonly head?: Turn
  readonly tail?: number
  readonly breath?: number
  readonly ears?: readonly [L: number, R: number]
  readonly toes?: Readonly<Record<Side, number>>
  readonly grip?: Readonly<Record<Side, number>>
  readonly shoulders?: Pose3d['shoulders']
  readonly arms: Readonly<Record<Side, LimbKey>>
  readonly legs: Readonly<Record<Side, LimbKey>>
  readonly expression?: WolfExpression
}

/** Lo que se sale del plano del dibujo en un punto del ciclo. */
export type Extra = HandTurn & {
  /** Unidades de más hacia fuera. */
  readonly knee?: PerSide<number>
  readonly ankle?: PerSide<number>
  readonly elbow?: PerSide<number>
  readonly wrist?: PerSide<number>
  /** Grados: punta arriba, canto hacia fuera y punta hacia fuera. */
  readonly foot?: PerSide<{
    readonly flex?: number
    readonly roll?: number
    readonly yaw?: number
  }>
  readonly toes?: PerSide<number>
  readonly bigToes?: PerSide<number>
  /** Hacia dónde doblan los codos: hacia fuera, arriba y delante. */
  readonly elbows?: Vec3
  /** La pelvis gira sobre esta cadera, que no se mueve. */
  readonly pivot?: Side
  /** Brazos estirados: el hombro se desliza en este sentido lo que falte. */
  readonly straight?: 'forward' | 'up'
  /** Lo que se mueve el cuerpo entero. */
  readonly shift?: Vec3
  /** Escápulas: hacia delante (separarlas) y hacia las orejas. */
  readonly shoulders?: Pose3d['shoulders']
  readonly hands?: PerSide<Placed>
  readonly feet?: PerSide<Placed>
  /** Grados de más: flexión, giro lateral e inclinación. */
  readonly pelvis?: Turn
  readonly spine?: Turn
  readonly chest?: Turn
  readonly neck?: Turn
  readonly head?: Turn
}

export type Depth =
  | {
      /** El clip de perfil vale tal cual; se añade la separación lateral. */
      readonly kind: 'profile'
      readonly camera: Camera3d
      readonly toeOut: number
      /** Flexión extra del cuello: boca arriba, la cabeza en 3D abulta más. */
      readonly neckLift?: number
      /** Lo que el perfil no puede contar, según el punto del ciclo. */
      readonly extra?: (progress: number) => Extra
      readonly width: {
        readonly knee: number
        readonly ankle: number
        readonly elbow: number
        readonly wrist: number
      }
    }
  | {
      /** El clip de frente vale; se añade lo que avanza cada parte. */
      readonly kind: 'front'
      readonly camera: Camera3d
      readonly toeOut: number
      readonly extra?: (progress: number) => Extra
      readonly forward: {
        readonly knee: number
        readonly ankle: number
        readonly elbow: number
        readonly wrist: number
      }
    }
  | {
      /** Movimiento escrito en 3D. */
      readonly kind: 'own'
      readonly camera: Camera3d
      readonly stances: readonly Stance[]
    }

type Profile = Extract<Depth, { kind: 'profile' }>
type Front = Extract<Depth, { kind: 'front' }>

/** Cara de la pared que queda a la espalda en las vistas de frente. */
export const BACKDROP = -42
/** Una caja alta, de frente, es esa pared; una baja, un banco. */
export const isBackdrop = (prop: SceneProp) =>
  prop.kind === 'box' && prop.h > 250
/** Giro de cabeza o tronco que el dibujo de frente cuenta de -1 a 1. */
const FULL_TURN = 35
const LEVEL: Turn = [0, 0, 0]
/** Apertura de un pie plano si no se dice otra. */
const TOE_OUT = 24

const inverse = ([x, y, z, w]: Quat): Quat => [0 - x, 0 - y, 0 - z, w]

/** Lleva manos y pies a donde diga el ejercicio, ya con el tronco colocado. */
function placed(extra: Extra, start: Pose3d): Pose3d {
  const { palms, roll, bent, straight } = extra
  const pose = limbsPlaced(extra, start)
  const reached = straight ? stretched(pose, straight) : pose
  return palms || roll || bent ? handsTurned(reached, extra) : reached
}

/** Gira las manos sobre el antebrazo: hacia un sitio o unos grados. */
function handsTurned(pose: Pose3d, { palms, roll, bent }: Extra): Pose3d {
  const { bones } = solvePose3d(pose)
  const turn = (side: Side): LimbPose => {
    let { rotation } = bones[`paw${side}`]
    const palm = palms?.[side]
    if (palm) {
      const way = palm.on ? rotate(palm.to, bones[palm.on].rotation) : palm.to
      const wrist = rotate(Y, rotation)
      const back = across(way, wrist)
      // Si apunta justo a lo largo de la mano, no hay giro que valga.
      if (back) {
        const z: Vec3 = [0 - back[0], 0 - back[1], 0 - back[2]]
        rotation = between(
          rotation,
          fromAxes(cross(wrist, z), wrist, z),
          palm.much ?? 1,
        )
      }
    }
    return {
      ...pose.arms[side],
      end: multiply(
        multiply(rotation, around(Y, OUT[side] * (roll?.[side] ?? 0))),
        fromTurn([
          0 - (bent?.[side]?.[0] ?? 0),
          0,
          OUT[side] * (bent?.[side]?.[1] ?? 0),
        ]),
      ),
    }
  }
  return { ...pose, arms: { L: turn('L'), R: turn('R') } }
}

/** Un brazo estirado mide esto; del todo recto parecería un palo. */
const ARM = 89.6
const GLIDE = 16

/** Desliza los hombros sobre el tórax hasta dejar los brazos estirados. */
function stretched(pose: Pose3d, way: 'forward' | 'up'): Pose3d {
  const slid = (amount: number): Pose3d => ({
    ...pose,
    shoulders: { forward: 0, up: 0, [way]: amount },
  })
  const reach = (amount: number) => {
    const { bones } = solvePose3d(slid(amount))
    const side = (key: Side) =>
      length(subtract(pose.arms[key].target, bones[`upperArm${key}`].position))
    return (side('L') + side('R')) / 2
  }
  // Al deslizarlos hacia las manos, la distancia baja.
  let [near, far] = [0 - GLIDE, GLIDE]
  for (let i = 0; i < 14; i += 1) {
    const middle = (near + far) / 2
    if (reach(middle) > ARM) near = middle
    else far = middle
  }
  return slid((near + far) / 2)
}

function limbsPlaced({ hands, feet }: Extra, pose: Pose3d): Pose3d {
  if (!hands && !feet) return pose
  const { bones } = solvePose3d(pose)
  const move = (
    limb: LimbPose,
    spot: Placed | undefined,
    root: Vec3,
  ): LimbPose => {
    if (!spot) return limb
    const { to, on, bend = limb.bend, tilt } = spot
    const parent = on && bones[on]
    const target = parent
      ? add(parent.position, rotate(to, parent.rotation))
      : to
    const way = unit(subtract(target, root))
    return {
      target: spot.straight && way ? add(root, way, ARM) : target,
      bend: parent && spot.bend ? rotate(bend, parent.rotation) : bend,
      ...(spot.aligned &&
        parent &&
        way && {
          end: multiply(
            parent.rotation,
            pointing(rotate(way, inverse(parent.rotation))),
          ),
        }),
      ...(tilt !== undefined && {
        end: multiply(parent?.rotation ?? around(X, 0), around(X, tilt)),
      }),
    }
  }
  return {
    ...pose,
    arms: {
      L: move(pose.arms.L, hands?.L, bones.upperArmL.position),
      R: move(pose.arms.R, hands?.R, bones.upperArmR.position),
    },
    legs: {
      L: move(pose.legs.L, feet?.L, bones.thighL.position),
      R: move(pose.legs.R, feet?.R, bones.thighR.position),
    },
  }
}

const BACKWARD: Vec3 = [0.35, 0.2, -1]

function profilePose(
  clip: WolfAnimationClip,
  { width, toeOut, neckLift = 0, extra: extraAt }: Profile,
  progress: number,
): { pose: Pose3d; expression: WolfExpression } {
  const { joints, expression } = sampleClip(clip, progress)
  const { bones } = solveSkeleton(joints, 'side')
  const extra = extraAt?.(progress - Math.floor(progress)) ?? {}
  const point = (id: BoneId, x: number): Vec3 => [
    x,
    GROUND_Y - bones[id].y,
    bones[id].x - STAGE / 2,
  ]
  const tilt = (degrees: number) => around(X, degrees)
  /** Separación de una articulación: la del ejercicio más la del momento. */
  const out = (name: keyof typeof width, side: Side) =>
    OUT[side] * (width[name] + (extra[name]?.[side] ?? 0))
  /** Una mano de apoyo va al punto exacto: al dibujo podía faltarle un poco. */
  const support = (side: Side): Vec3 | undefined => {
    const spot = clip.rig?.hands?.[side]
    const planted = clip.rig?.palms?.[side]?.startsWith('floor')
    if (!planted || !spot || 'bone' in spot) {
      return undefined
    }
    return [out('wrist', side), GROUND_Y - spot[1], spot[0] - STAGE / 2]
  }
  const arm = (side: Side): LimbPose => {
    const planted = support(side)
    // Con la mano en el suelo el codo mira siempre atrás: el del dibujo, casi
    // recto, cambiaba de lado de golpe.
    const elbow = extra.elbows ?? (planted && BACKWARD)
    return {
      target: planted ?? point(`paw${side}`, out('wrist', side)),
      bend: elbow
        ? [OUT[side] * elbow[0], elbow[1], elbow[2]]
        : subtract(
            point(`forearm${side}`, out('elbow', side)),
            point(`upperArm${side}`, OUT[side] * SHOULDER),
          ),
      end: tilt(bones[`paw${side}`].rot),
    }
  }
  const leg = (side: Side): LimbPose => {
    const { flex, roll = 0, yaw = 0 } = extra.foot?.[side] ?? {}
    const rot =
      flex === undefined
        ? bones[`foot${side}`].rot
        : bones[`shin${side}`].rot - flex
    return {
      target: point(`foot${side}`, out('ankle', side)),
      bend: subtract(
        point(`shin${side}`, out('knee', side)),
        point(`thigh${side}`, OUT[side] * HIP),
      ),
      end: multiply(
        multiply(around(Y, OUT[side] * (toeOut + yaw)), tilt(rot)),
        around(Z, 0 - OUT[side] * roll),
      ),
    }
  }
  const turned = (
    name: 'spine' | 'chest' | 'neck' | 'head',
    flex: number,
  ): Turn => {
    const [more, twist, lean] = extra[name] ?? LEVEL
    return [flex + more, twist, lean]
  }
  const toes = {
    L: extra.toes?.L ?? joints.toeL,
    R: extra.toes?.R ?? joints.toeR,
  }
  const upright = tilt(bones.pelvis.rot)
  const turn = multiply(upright, fromTurn(extra.pelvis ?? LEVEL))
  const socket: Vec3 = [extra.pivot ? OUT[extra.pivot] * HIP : 0, -6, 0]
  const held: Vec3 = extra.pivot
    ? subtract(rotate(socket, upright), rotate(socket, turn))
    : [0, 0, 0]
  return {
    pose: placed(extra, {
      pelvis: add(add(point('pelvis', 0), held), extra.shift ?? [0, 0, 0]),
      turn,
      spine: turned('spine', joints.spineRot),
      chest: turned('chest', joints.chestRot),
      neck: turned('neck', joints.neckRot + neckLift),
      head: turned('head', joints.headRot),
      tail: joints.tailRot,
      breath: joints.breath,
      ...(extra.shoulders && { shoulders: extra.shoulders }),
      ears: [joints.earLRot, joints.earRRot],
      toes,
      ...(extra.bigToes && {
        bigToes: {
          L: extra.bigToes.L ?? toes.L,
          R: extra.bigToes.R ?? toes.R,
        },
      }),
      grip: { L: joints.gripL, R: joints.gripR },
      arms: { L: arm('L'), R: arm('R') },
      legs: { L: leg('L'), R: leg('R') },
    }),
    expression,
  }
}

function frontPose(
  clip: WolfAnimationClip,
  { forward, toeOut, extra: extraAt }: Front,
  progress: number,
): { pose: Pose3d; expression: WolfExpression } {
  const { joints, expression } = sampleClip(clip, progress)
  const { bones } = solveSkeleton(joints, 'front')
  const extra = extraAt?.(progress - Math.floor(progress)) ?? {}
  const point = (id: BoneId, z: number): Vec3 => [
    bones[id].x - STAGE / 2,
    GROUND_Y - bones[id].y,
    z,
  ]
  // En pantalla, girar a la derecha es ladearse hacia +X.
  const lean = (
    name: 'pelvis' | 'spine' | 'chest' | 'neck' | 'head',
    degrees: number,
    turned = 0,
  ): Turn => {
    const [flex, twist, side] = extra[name] ?? LEVEL
    return [flex, twist + turned * FULL_TURN, side - degrees]
  }
  const arm = (side: Side): LimbPose => ({
    target: point(`paw${side}`, forward.wrist),
    bend: subtract(
      point(`forearm${side}`, forward.elbow),
      point(`upperArm${side}`, 0),
    ),
  })
  const leg = (side: Side): LimbPose => ({
    target: point(`foot${side}`, forward.ankle),
    bend: subtract(
      point(`shin${side}`, forward.knee),
      point(`thigh${side}`, 0),
    ),
    end: around(Y, OUT[side] * toeOut),
  })
  return {
    pose: placed(extra, {
      pelvis: add(point('pelvis', 0), extra.shift ?? [0, 0, 0]),
      turn: fromTurn(lean('pelvis', joints.pelvisRot)),
      spine: lean('spine', joints.spineRot),
      chest: lean('chest', joints.chestRot, joints.torsoTurn),
      neck: lean('neck', joints.neckRot),
      head: lean('head', joints.headRot, joints.headTurn),
      tail: joints.tailRot,
      breath: joints.breath,
      ...(extra.shoulders && { shoulders: extra.shoulders }),
      ears: [joints.earLRot, joints.earRRot],
      toes: { L: joints.toeL, R: joints.toeR },
      grip: { L: joints.gripL, R: joints.gripR },
      arms: { L: arm('L'), R: arm('R') },
      legs: { L: leg('L'), R: leg('R') },
    }),
    expression,
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
]
/** Por el camino corto: de 350° a 10° se pasa por 0°. */
const mixAngle = (a: number, b: number, t: number) =>
  a + (((((b - a + 180) % 360) + 360) % 360) - 180) * t

function endTurn(
  side: Side,
  from: LimbKey,
  to: LimbKey,
  t: number,
): Quat | undefined {
  const { end } = from
  if (!end || end === 'follow') return undefined
  const rest = end === 'flat' ? OUT[side] * TOE_OUT : 0
  const yaw = mixAngle(from.yaw ?? rest, to.yaw ?? rest, t)
  if (end === 'flat') {
    const pitch = mix(from.pitch ?? 0, to.pitch ?? 0, t)
    return multiply(around(Y, yaw), around(X, pitch))
  }
  // Palma abajo: los dedos, que en reposo cuelgan, apuntan a `yaw`.
  const angle = (yaw * Math.PI) / 180
  const wrist: Vec3 = [-Math.sin(angle), 0, -Math.cos(angle)]
  return fromAxes([-wrist[2], 0, wrist[0]], wrist, Y)
}

function ownPose({
  from,
  to,
  t,
}: {
  from: Stance
  to: Stance
  t: number
}): Pose3d {
  const turn = (name: 'spine' | 'chest' | 'neck' | 'head') =>
    mix3(from[name] ?? LEVEL, to[name] ?? LEVEL, t)
  const limb = (side: Side, a: LimbKey, b: LimbKey): LimbPose => {
    const end = endTurn(side, a, b, t)
    return {
      target: mix3(a.to, b.to, t),
      bend: unit(mix3(a.bend, b.bend, t)) ?? a.bend,
      ...(end && { end }),
    }
  }
  /** Lo que va pegado a un hueso, girado o estirado se coloca al final. */
  const spot = (a: LimbKey, b: LimbKey): Placed | undefined =>
    a.on || a.tilt !== undefined || a.aligned || a.straight
      ? {
          ...a,
          to: mix3(a.to, b.to, t),
          bend: unit(mix3(a.bend, b.bend, t)) ?? a.bend,
          tilt: a.tilt === undefined ? undefined : mix(a.tilt, b.tilt ?? 0, t),
        }
      : undefined
  const spots = (name: 'arms' | 'legs') => ({
    L: spot(from[name].L, to[name].L),
    R: spot(from[name].R, to[name].R),
  })
  /** Si solo la tiene una de las dos posturas, se gira poco a poco. */
  const palm = (side: Side) => {
    const [a, b] = [from.palms?.[side], to.palms?.[side]]
    if (!a) return b && { ...b, much: t }
    return b ? { ...a, to: mix3(a.to, b.to, t) } : { ...a, much: 1 - t }
  }
  const bent = (side: Side) => {
    const [a, b] = [from.bent?.[side] ?? [0, 0], to.bent?.[side] ?? [0, 0]]
    return [mix(a[0], b[0], t), mix(a[1], b[1], t)] as const
  }
  const limbs = (name: 'arms' | 'legs') => ({
    L: limb('L', from[name].L, to[name].L),
    R: limb('R', from[name].R, to[name].R),
  })
  const sides = (name: 'toes' | 'grip') => ({
    L: mix(from[name]?.L ?? 0, to[name]?.L ?? 0, t),
    R: mix(from[name]?.R ?? 0, to[name]?.R ?? 0, t),
  })
  const pose: Pose3d = {
    pelvis: mix3(from.pelvis, to.pelvis, t),
    turn: fromTurn(mix3(from.turn, to.turn, t)),
    spine: turn('spine'),
    chest: turn('chest'),
    neck: turn('neck'),
    head: turn('head'),
    tail: mix(from.tail ?? 0, to.tail ?? 0, t),
    breath: mix(from.breath ?? 0, to.breath ?? 0, t),
    ears: [
      mix(from.ears?.[0] ?? 0, to.ears?.[0] ?? 0, t),
      mix(from.ears?.[1] ?? 0, to.ears?.[1] ?? 0, t),
    ],
    toes: sides('toes'),
    grip: sides('grip'),
    ...((from.shoulders ?? to.shoulders) && {
      shoulders: {
        forward: mix(
          from.shoulders?.forward ?? 0,
          to.shoulders?.forward ?? 0,
          t,
        ),
        up: mix(from.shoulders?.up ?? 0, to.shoulders?.up ?? 0, t),
      },
    }),
    arms: limbs('arms'),
    legs: limbs('legs'),
  }
  return placed(
    {
      hands: spots('arms'),
      feet: spots('legs'),
      ...((from.palms ?? to.palms) && {
        palms: { L: palm('L'), R: palm('R') },
      }),
      ...((from.bent ?? to.bent) && {
        bent: { L: bent('L'), R: bent('R') },
      }),
      ...((from.roll ?? to.roll) && {
        roll: {
          L: mix(from.roll?.L ?? 0, to.roll?.L ?? 0, t),
          R: mix(from.roll?.R ?? 0, to.roll?.R ?? 0, t),
        },
      }),
    },
    pose,
  )
}

/** Postura 3D en un punto del ciclo, si el clip sabe hacerse en 3D. */
export function sampleDepth(
  clip: WolfAnimationClip,
  progress: number,
): { pose: Pose3d; expression: WolfExpression } | undefined {
  const { depth } = clip
  if (!depth) return undefined
  if (depth.kind === 'profile') return profilePose(clip, depth, progress)
  if (depth.kind === 'front') return frontPose(clip, depth, progress)
  const frames = framesAt(depth.stances, progress, clip.loop)
  return { pose: ownPose(frames), expression: frames.expression }
}
