import type { CosmeticSlot } from '../gamification/types'
import type { Depth } from './depth'

/**
 * Ángulos en grados. En reposo todo vale 0: Floki de pie, brazos y piernas
 * colgando.
 *
 * Perfil (mira a la derecha): positivo = flexión anatómica. Tronco, cuello y
 * cabeza hacia delante; brazo y muslo hacia delante; codo y rodilla doblados;
 * punta del pie arriba; cola arriba.
 *
 * Frente: tronco, cuello y cabeza se inclinan hacia la derecha de la imagen;
 * hombros y caderas se separan del cuerpo; codos y rodillas doblan hacia dentro.
 */
export type JointAngles = {
  readonly pelvisX: number
  readonly pelvisY: number
  readonly pelvisRot: number
  readonly spineRot: number
  readonly chestRot: number
  readonly neckRot: number
  readonly headRot: number
  readonly earLRot: number
  readonly earRRot: number
  readonly tailRot: number
  readonly shoulderL: number
  readonly elbowL: number
  readonly wristL: number
  readonly shoulderR: number
  readonly elbowR: number
  readonly wristR: number
  readonly hipL: number
  readonly kneeL: number
  readonly ankleL: number
  readonly hipR: number
  readonly kneeR: number
  readonly ankleR: number
  /** Aire en el pecho: 0 vacío, 1 lleno. */
  readonly breath: number
  /** Dedos del pie: positivo, hacia arriba. */
  readonly toeL: number
  readonly toeR: number
  /** Mano: -1 abierta del todo, 0 relajada, 1 puño. */
  readonly gripL: number
  readonly gripR: number
  /** Solo de frente, -1..1: gira hacia la izquierda o la derecha de la imagen. */
  readonly headTurn: number
  readonly torsoTurn: number
  /** Escorzo (1 = largo real): el hueso apunta hacia quien mira. */
  readonly upperArmLenL: number
  readonly upperArmLenR: number
  readonly forearmLenL: number
  readonly forearmLenR: number
  readonly thighLenL: number
  readonly thighLenR: number
  readonly shinLenL: number
  readonly shinLenR: number
  /** En clips con `rig`: altura y desplazamiento respecto al ancla. */
  readonly lift: number
  readonly shift: number
}

export type JointName = keyof JointAngles

export const WOLF_EXPRESSIONS = [
  'smirk-rebel',
  'focused',
  'zen-closed',
  'effort',
  'howl-happy',
  'sleepy',
  'wink',
] as const

export type WolfExpression = (typeof WOLF_EXPRESSIONS)[number]

export type WolfView = 'side' | 'front'

export const HIGHLIGHT_JOINTS = [
  'neck',
  'shoulders',
  'thoracic',
  'lumbar',
  'hips',
  'knees',
  'ankles',
  'wrists',
] as const

export type HighlightJoint = (typeof HIGHLIGHT_JOINTS)[number]

export type WolfKeyframe = {
  /** 0..1 dentro del ciclo. */
  readonly at: number
  /** Lo que falte se toma de la pose neutra de la vista. */
  readonly joints: Partial<JointAngles>
  /** Si falta, sigue la del fotograma anterior. */
  readonly expression?: WolfExpression
}

export type Side = 'L' | 'R'

export type BoneName =
  | 'pelvis'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'mask'
  | 'face'
  | 'earL'
  | 'earR'
  | 'tail'
  | `${'upperArm' | 'forearm' | 'paw' | 'fingers' | 'thigh' | 'shin' | 'foot' | 'toe'}${Side}`

/** Punto fijo del escenario o pegado a un hueso (en sus coordenadas). */
export type Target =
  | readonly [x: number, y: number]
  | { readonly bone: BoneName; readonly x: number; readonly y: number }

type PerSide<T> = { readonly L?: T; readonly R?: T }

/**
 * Apoyos que se mantienen durante todo el ciclo. Se resuelven en cada
 * fotograma, así manos y pies no patinan entre poses.
 */
export type WolfRigging = {
  /** Hueso que no se desplaza. Sin `y`, la figura descansa en el suelo. */
  readonly anchor: {
    readonly bone: BoneName
    readonly x: number
    readonly y?: number
  }
  /** Muñecas y tobillos que buscan un punto (cinemática inversa). */
  readonly hands?: PerSide<Target>
  readonly feet?: PerSide<Target>
  /** Codos que doblan al revés. */
  readonly flipElbow?: readonly Side[]
  /** Pies planos en el suelo. */
  readonly flat?: readonly Side[]
  /** Pies de puntillas, con los dedos apoyados. */
  readonly tiptoe?: readonly Side[]
  /** Palmas en el suelo (dedos delante o hacia atrás) o en una pared. */
  readonly palms?: PerSide<'floor' | 'floor-back' | 'wall'>
  /** De frente: brazos por delante de la cabeza (manos en la cara). */
  readonly armsOver?: boolean
}

/** Utilería del ejercicio. */
export type SceneProp =
  | {
      readonly kind: 'wall'
      readonly x: number
      readonly facing: 'left' | 'right'
    }
  | {
      readonly kind: 'box'
      readonly x: number
      readonly y: number
      readonly w: number
      readonly h: number
    }
  | { readonly kind: 'chair'; readonly x: number; readonly y: number }
  | { readonly kind: 'bar'; readonly y: number }
  | {
      readonly kind: 'ball'
      readonly x: number
      readonly y: number
      readonly r: number
    }
  | { readonly kind: 'band'; readonly from: Target; readonly to: Target }
  | {
      readonly kind: 'dumbbell' | 'kettlebell'
      readonly side: Side
    }

export type WolfAnimationClip = {
  readonly id: string
  readonly view: WolfView
  readonly cycleDurationMs: number
  readonly highlightJoints: readonly HighlightJoint[]
  readonly keyframes: readonly WolfKeyframe[]
  /** `false`: se reproduce una vez y se queda en el último fotograma. */
  readonly loop?: boolean
  readonly rig?: WolfRigging
  readonly scene?: readonly SceneProp[]
  /** Encuadre cercano: centro y lado del cuadrado visible. */
  readonly camera?: readonly [x: number, y: number, size: number]
  /** Fotograma (0..1) que se muestra con movimiento reducido. */
  readonly stillAt?: number
  /** Lo que el dibujo plano no dice y Floki en 3D necesita. */
  readonly depth?: Depth
}

/** Accesorios que lleva puestos, por hueco. */
export type WolfOutfit = Partial<Record<CosmeticSlot, string>>
