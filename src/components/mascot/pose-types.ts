import type { CosmeticSlot } from '@/domain/gamification'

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

export type WolfAnimationClip = {
  readonly id: string
  readonly view: WolfView
  readonly cycleDurationMs: number
  readonly highlightJoints: readonly HighlightJoint[]
  readonly keyframes: readonly WolfKeyframe[]
  /** `false`: se reproduce una vez y se queda en el último fotograma. */
  readonly loop?: boolean
  /** Fotograma (0..1) que se muestra con movimiento reducido. */
  readonly stillAt?: number
}

/** Accesorios que lleva puestos, por hueco. */
export type WolfOutfit = Partial<Record<CosmeticSlot, string>>
