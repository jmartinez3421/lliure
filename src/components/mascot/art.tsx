import type { ReactNode } from 'react'
import type { WolfView } from '@/domain/mascot/types'
import { BONE, type BoneId } from '@/domain/mascot/skeleton'

/**
 * Dibujo de cada hueso en coordenadas locales (origen en la articulación, hueso
 * hacia abajo). `shape` es la silueta: se pinta dos veces, primero con trazo
 * oscuro y luego rellena, para que el contorno sea continuo entre huesos.
 * `detail` va encima.
 */
export type BoneArt = { shape: ReactNode; detail?: ReactNode }

export const COLOR = {
  /** Manto gris: lomo, hombros y gorro. */
  fur: 'var(--floki-fur)',
  furFar: 'var(--floki-fur-far)',
  /** Borde de las orejas y antifaz junto a los ojos. */
  dark: 'var(--floki-fur-dark)',
  mask: 'var(--floki-fur-mask)',
  /** Pelo crema: la base de todo el cuerpo. */
  snow: 'var(--floki-snow)',
  snowFar: 'var(--floki-snow-far)',
  line: 'var(--floki-line)',
  eye: 'var(--floki-eye)',
  ear: 'var(--floki-ear)',
  lens: 'var(--floki-lens)',
  red: 'var(--floki-red)',
  gold: 'var(--floki-gold)',
} as const

/** Miembro que se estrecha de un radio a otro. */
function limb(from: number, to: number, length: number): string {
  return `M${-from} 0A${from} ${from} 0 0 1 ${from} 0L${to} ${length}A${to} ${to} 0 0 1 ${-to} ${length}Z`
}

/** Tramo de tronco: igual que `limb`, pero hacia arriba. */
function trunk(from: number, to: number, length: number): string {
  return `M${-from} 0A${from} ${from} 0 0 0 ${from} 0L${to} ${-length}A${to} ${to} 0 0 0 ${-to} ${-length}Z`
}

const thin = {
  fill: 'none',
  stroke: COLOR.line,
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const snow = (far: boolean) => (far ? COLOR.snowFar : COLOR.snow)
const fur = (far: boolean) => (far ? COLOR.furFar : COLOR.fur)

/** Mechones de pelo sobre el crema. */
const tuft = { ...thin, stroke: COLOR.snowFar } as const

/** El mismo trazo a los dos lados. */
const mirrored = (path: ReactNode) => (
  <>
    {path}
    <g transform="scale(-1 1)">{path}</g>
  </>
)

const arms = (key: 'L' | 'R', far: boolean, view: WolfView) =>
  ({
    [`upperArm${key}`]: {
      shape: <path d={limb(13, 10, BONE.upperArm)} />,
      detail: (
        <path
          fill={fur(far)}
          d={
            view === 'side' && !far
              ? 'M-16.4 -2A16.4 16.4 0 0 1 16.4 -2L12.5 15L8 10L4 21L-1 13L-6 22L-12.2 13Z'
              : 'M-13 0A13 13 0 0 1 13 0L12 15L7.5 10L4 20L-1 12L-6 21L-12 13Z'
          }
        />
      ),
    },
    [`forearm${key}`]: { shape: <path d={limb(10.5, 8, BONE.forearm)} /> },
    [`paw${key}`]: {
      shape: <ellipse cy="5" rx="10" ry="9" />,
      detail: <ellipse cy="5" rx="10" ry="9" fill={snow(far)} />,
    },
    [`fingers${key}`]: {
      shape: <path d={FINGERS} />,
      detail: (
        <>
          <path d={FINGERS} fill={snow(far)} />
          <path {...thin} d="M-3.3 3V7M3.3 3V7" />
        </>
      ),
    },
  }) as Partial<Record<BoneId, BoneArt>>

const legs = (key: 'L' | 'R', far: boolean, view: WolfView) =>
  ({
    [`thigh${key}`]: { shape: <path d={limb(18, 12.5, BONE.thigh)} /> },
    [`shin${key}`]: { shape: <path d={limb(12.5, 8.5, BONE.shin)} /> },
    [`foot${key}`]:
      view === 'side'
        ? {
            shape: <path d={FOOT_SIDE} />,
            detail: (
              <>
                <path d={FOOT_SIDE} fill={snow(far)} />
              </>
            ),
          }
        : {
            shape: <ellipse cy="3" rx="14" ry="10" />,
            detail: (
              <>
                <ellipse cy="3" rx="14" ry="10" fill={snow(far)} />
                <path {...thin} d="M-4.5 7V12M4.5 7V12" />
              </>
            ),
          },
    ...(view === 'side' && {
      [`toe${key}`]: {
        shape: <path d={TOE} />,
        detail: (
          <>
            <path d={TOE} fill={snow(far)} />
            <path {...thin} d="M4 1.5Q2.5 4 4 6" />
          </>
        ),
      },
    }),
  }) as Partial<Record<BoneId, BoneArt>>

/** Tres dedos en una pieza: se encogen al cerrar la mano. */
const FINGERS =
  'M-10 -3V4A3.4 4.5 0 0 0 -3.3 5A3.4 4.5 0 0 0 3.3 5A3.4 4.5 0 0 0 10 4V-3Z'

const TOE = 'M-2 -5C4 -5 11 -3 12 3C12 6 10 7 7 7L-2 7Z'

const FOOT_SIDE = 'M-9 -5L9 -5C11 -2 17 -1 20 2L20 13L-9 13C-14 12 -13 1 -9 -5Z'

const HEAD_SIDE =
  'M-10 4L-14 -5L-26 -1L-25 -13L-36 -17L-30 -30C-34 -54 -16 -74 8 -73C24 -72 33 -62 37 -50C44 -48 54 -44 60 -38C66 -32 65 -24 59 -21C50 -13 36 -6 22 -4L14 3L6 -2Z'

const HEAD_FRONT =
  'M0 1C-12 1 -22 -2 -29 -8L-43 -3L-39 -15L-52 -18L-42 -30C-46 -58 -28 -76 0 -76C28 -76 46 -58 42 -30L52 -18L39 -15L43 -3L29 -8C22 -2 12 1 0 1Z'

const EAR = 'M-15 12C-16 -8 -9 -25 1 -36C11 -26 17 -8 15 12Z'
const EAR_CREAM = 'M-12.3 13C-13 -6 -7.5 -19 0.5 -28.5C8 -19 14 -6 12.6 13Z'
const EAR_INNER = 'M-7 11C-7.5 -4 -3.5 -13 1 -20C5.5 -12 8 -3 7.5 11Z'

/** Punta y borde negros, dentro crema y rosa. */
const ear = (tilt: number, far: boolean): BoneArt => ({
  shape: (
    <g transform={`rotate(${tilt})`}>
      <path d={EAR} />
    </g>
  ),
  detail: (
    <g transform={`rotate(${tilt})`}>
      <path d={EAR} fill={COLOR.dark} />
      <path d={EAR_CREAM} fill={snow(far)} />
      <path d={EAR_INNER} fill={COLOR.ear} opacity={far ? 0.7 : 1} />
    </g>
  ),
})

const SIDE: Partial<Record<BoneId, BoneArt>> = {
  ...arms('L', true, 'side'),
  ...arms('R', false, 'side'),
  ...legs('L', true, 'side'),
  ...legs('R', false, 'side'),
  tail: {
    shape: (
      <path d="M8 -9C-10 -16 -32 -10 -46 6C-58 20 -58 38 -46 46C-46 34 -34 30 -20 22C-8 16 6 14 10 8Z" />
    ),
    detail: (
      <path
        fill={COLOR.fur}
        d="M8 -9C-10 -16 -32 -10 -46 6C-50 11 -53 17 -54 23C-49 19 -46 14 -42 14C-40 8 -34 10 -31 4C-26 8 -22 2 -18 6C-12 2 -4 6 2 2L9 2Z"
      />
    ),
  },

  pelvis: {
    shape: <ellipse cx="-1" cy="-1" rx="25" ry="24" />,
    detail: (
      <path
        fill={COLOR.fur}
        d="M4 -25C-12 -27 -26 -14 -26 -1C-26 13 -14 23 -4 23L-9 14L-3 8L-9 0L-2 -8L-6 -16Z"
      />
    ),
  },

  spine: {
    shape: <path d={trunk(23, 24, BONE.spine)} />,
    detail: (
      <path
        fill={COLOR.fur}
        d="M-23 5L-24.5 -44L-2 -44L-7 -33L-1 -25L-8 -14L-2 -5L-7 5Z"
      />
    ),
  },

  chest: {
    shape: <ellipse cx="0" cy="-19" rx="27" ry="30" />,
    detail: (
      <>
        <path
          fill={COLOR.fur}
          d="M-4 11C-18 10 -27 -4 -27 -19C-27 -36 -16 -49 0 -49L-4 -40L3 -34L-5 -26L1 -16L-7 -8L-1 2Z"
        />
        <path {...tuft} d="M12 -30L17 -22L20 -29M8 -14L13 -5L18 -13" />
      </>
    ),
  },

  neck: {
    shape: <path d="M-24 14C-25 2 -17 -6 -17 -20L16 -20C17 -8 26 -2 28 12Z" />,
    detail: (
      <path
        fill={COLOR.fur}
        d="M-24 14C-25 2 -17 -6 -17 -20L0 -20L-5 -11L1 -5L-8 2L-5 14Z"
      />
    ),
  },

  earL: ear(16, true),
  earR: ear(-10, false),
  head: {
    shape: <path d={HEAD_SIDE} />,
    detail: (
      <>
        <path
          fill={COLOR.fur}
          d="M-30 -34C-33 -56 -16 -74 8 -73C22 -72 31 -64 35.5 -53L30 -49C26 -57 14 -57 10 -48C8 -39 0 -32 -10 -30C-18 -29 -25 -30 -30 -34Z"
        />
        <path
          fill={COLOR.mask}
          d="M13 -48C11 -40 5 -35 -3 -32C-12 -29 -22 -29 -29 -33C-22 -36 -19 -41 -10 -44C-2 -47 6 -49 13 -48Z"
        />
        <ellipse
          cx="22"
          cy="-60"
          rx="6"
          ry="3.2"
          fill={COLOR.snow}
          transform="rotate(20 22 -60)"
        />
        <path {...tuft} d="M-20 -14L-12 -9L-12 -18M-4 -8L3 -3" />
      </>
    ),
  },
}

const FRONT: Partial<Record<BoneId, BoneArt>> = {
  ...arms('L', false, 'front'),
  ...arms('R', false, 'front'),
  ...legs('L', false, 'front'),
  ...legs('R', false, 'front'),
  tail: {
    shape: (
      <path d="M-6 4C18 14 34 8 44 -8C52 -22 64 -26 74 -20C80 4 66 32 36 36C16 38 0 26 -8 14Z" />
    ),
    detail: (
      <path
        fill={COLOR.fur}
        d="M-6 4C18 14 34 8 44 -8C50 -19 59 -24 67 -22C61 -14 60 -8 54 -4C52 4 46 4 42 10C36 10 32 16 26 14C18 20 6 16 -4 12Z"
      />
    ),
  },

  pelvis: {
    shape: <ellipse cx="0" cy="0" rx="31" ry="25" />,
    detail: mirrored(
      <path
        fill={COLOR.fur}
        d="M-28.5 -11C-33 -2 -32 11 -22.5 18L-24 8L-20 2L-26 -4Z"
      />,
    ),
  },

  spine: {
    shape: <path d={trunk(27, 28, BONE.spine)} />,
    detail: mirrored(
      <path
        fill={COLOR.fur}
        d="M-27 2L-28 -42L-20 -42L-24 -32L-19 -24L-24 -14L-20 -5L-24 2Z"
      />,
    ),
  },

  chest: {
    shape: <ellipse cx="0" cy="-18" rx="35" ry="30" />,
    detail: (
      <>
        {mirrored(
          <path
            fill={COLOR.fur}
            d="M-17 -44C-29 -40 -35 -29 -35 -18C-35 -6 -31 3 -26 6L-20 -2L-26 -10L-20 -18L-26 -27L-19 -34Z"
          />,
        )}
        <path {...tuft} d="M-12 -12L-6 -3L0 -11L6 -3L12 -12M-6 4L0 11L6 4" />
      </>
    ),
  },

  neck: {
    shape: <path d="M-34 12C-32 2 -24 -4 -22 -18L22 -18C24 -4 32 2 34 12Z" />,
    detail: (
      <>
        {mirrored(
          <path
            fill={COLOR.fur}
            d="M-22 -18L-15 -18C-17 -8 -21 -2 -24 5L-27 13L-34 12C-32 2 -24 -4 -22 -18Z"
          />,
        )}
        <path {...tuft} d="M-15 1L-10 9L-4 2L0 10L4 2L10 9L15 1" />
      </>
    ),
  },

  earL: ear(14, false),
  earR: ear(-14, false),
  head: { shape: <path d={HEAD_FRONT} /> },
  mask: {
    shape: null,
    detail: (
      <>
        {mirrored(
          <>
            <path
              fill={COLOR.fur}
              d="M-5 -75.500C-28 -75 -45 -57 -42.5 -33L-37 -29C-30 -31 -28 -39 -26 -45C-20 -51 -12 -51 -7 -45L-4 -56Z"
            />
            <path
              fill={COLOR.mask}
              d="M-43 -47C-43.8 -41 -43.4 -36 -42.8 -33L-37 -28.5C-34 -32 -29 -33 -26 -36L-25 -46C-31 -45 -38 -49 -43 -47Z"
            />
            <ellipse
              cx="-14"
              cy="-56"
              rx="5.5"
              ry="3.2"
              fill={COLOR.snow}
              transform="rotate(-18 -14 -56)"
            />
          </>,
        )}
        <path {...tuft} d="M-22 -29C-24 -16 -15 -5 0 -3C15 -5 24 -16 22 -29" />
      </>
    ),
  },
}

export const ART: Record<WolfView, Partial<Record<BoneId, BoneArt>>> = {
  side: SIDE,
  front: FRONT,
}

/** Tramo final del muslo, sin salirse de su ancho. */
const KNEE = <path d="M-14.2 40H14.2L12.5 60H-12.5Z" />

type Layer = {
  bones: readonly BoneId[]
  far?: boolean
  /** Relleno que borra el contorno donde el miembro se une al cuerpo. */
  blend?: { bone: BoneId; shape: ReactNode }
}

/** Capas de atrás hacia delante. */
const LAYERS: Record<WolfView, readonly Layer[]> = {
  side: [
    { bones: ['tail'] },
    { bones: ['upperArmL', 'forearmL', 'pawL', 'fingersL'], far: true },
    { bones: ['thighL', 'shinL', 'toeL', 'footL'], far: true },
    { bones: ['earL'], far: true },
    { bones: ['neck', 'pelvis', 'spine', 'chest'] },
    { bones: ['earR', 'head'] },
    {
      bones: ['thighR', 'shinR', 'toeR', 'footR'],
      blend: { bone: 'thighR', shape: <circle r="21.2" /> },
    },
    {
      bones: ['upperArmR', 'forearmR', 'pawR', 'fingersR'],
      blend: { bone: 'upperArmR', shape: <circle r="16.2" /> },
    },
  ],
  front: [
    { bones: ['tail'] },
    { bones: ['thighL', 'thighR'] },
    { bones: ['neck', 'pelvis', 'spine', 'chest'] },
    { bones: ['shinL', 'footL'], blend: { bone: 'thighL', shape: KNEE } },
    { bones: ['shinR', 'footR'], blend: { bone: 'thighR', shape: KNEE } },
    { bones: ['upperArmL', 'forearmL', 'pawL', 'fingersL'] },
    { bones: ['upperArmR', 'forearmR', 'pawR', 'fingersR'] },
    { bones: ['earL', 'earR', 'head', 'mask'] },
  ],
}

const isArm = ({ bones }: Layer) => bones[0]!.startsWith('upperArm')

/** Capas de una vista; `armsOver` pinta los brazos por encima de la cabeza. */
export function layersFor(view: WolfView, armsOver = false): readonly Layer[] {
  const layers = LAYERS[view]
  return armsOver
    ? [
        ...layers.filter((layer) => !isArm(layer)),
        ...layers.filter((layer) => isArm(layer)),
      ]
    : layers
}
