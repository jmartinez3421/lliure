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
  /** Gris: gorro y costados. */
  fur: 'var(--floki-fur)',
  /** Silla del lomo, base de la cola y canto de las orejas; y banda del ojo a la oreja. */
  dark: 'var(--floki-fur-dark)',
  mask: 'var(--floki-fur-mask)',
  /** Pelo crema: la base de todo el cuerpo. */
  snow: 'var(--floki-snow)',
  snowFar: 'var(--floki-snow-far)',
  line: 'var(--floki-line)',
  eye: 'var(--floki-eye)',
  ear: 'var(--floki-ear)',
  tongue: 'var(--floki-tongue)',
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

/** Mechones de pelo sobre el crema. */
const tuft = { ...thin, stroke: COLOR.snowFar } as const

/** El mismo trazo a los dos lados. */
const mirrored = (path: ReactNode) => (
  <>
    {path}
    <g transform="scale(-1 1)">{path}</g>
  </>
)

const arms = (key: 'L' | 'R', far: boolean) =>
  ({
    [`upperArm${key}`]: { shape: <path d={limb(13, 10, BONE.upperArm)} /> },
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
const EAR_EDGE =
  'M-15.2 4C-15 -11 -8.5 -26 1 -36C10.5 -26 15.5 -11 15.3 4C14 -9 8.5 -21 0.6 -30C-7.5 -21 -13 -9 -15.2 4Z'
const EAR_INNER = 'M-8.5 11C-9 -5 -4.5 -16 1 -23.5C7 -15 10 -4 9 11Z'

/** Crema y rosa, con un canto oscuro fino y la punta negra. */
const ear = (tilt: number, far: boolean): BoneArt => ({
  shape: (
    <g transform={`rotate(${tilt})`}>
      <path d={EAR} />
    </g>
  ),
  detail: (
    <g transform={`rotate(${tilt})`}>
      <path d={EAR_EDGE} fill={COLOR.dark} />
      <path d={EAR_INNER} fill={COLOR.ear} opacity={far ? 0.7 : 1} />
    </g>
  ),
})

/** Plumero enroscado hacia el lomo. */
const TAIL =
  'M8 9C-6 14 -20 15 -26 19Q-39.3 26.9 -50.0 27.1L-46.6 19.7Q-57.4 23.7 -66.9 18.7L-60.3 13.8Q-71.7 12.1 -77.6 3.2L-69.5 2.1Q-78.6 -4.9 -79.6 -15.6L-71.9 -12.6Q-76.6 -23.1 -72.3 -33.0L-66.9 -26.7Q-66.0 -38.2 -57.5 -44.7L-55.9 -36.6Q-49.5 -46.2 -38.9 -47.9L-41.3 -40.0Q-31.1 -45.4 -18.3 -44.7C-14 -30 -16 -20 -24 -14C-16 -8 -6 -8 8 -9Z'

const tail = (transform?: string): BoneArt => ({
  shape: <path d={TAIL} transform={transform} />,
  detail: (
    <g transform={transform}>
      <path
        fill={COLOR.dark}
        d="M9 -9C-4 -8 -14 -8 -20 -11L-17 -3L-25 2L-17 6L-22 13C-12 12 -2 11 9 9Z"
      />
      <path
        {...tuft}
        d="M-30 -10C-40 -6 -48 -12 -45 -22M-50 6L-57 1L-57 9M-36 9L-42 5M-56 -14L-60 -20"
      />
    </g>
  ),
})

const SIDE: Partial<Record<BoneId, BoneArt>> = {
  ...arms('L', true),
  ...arms('R', false),
  ...legs('L', true, 'side'),
  ...legs('R', false, 'side'),
  tail: tail(),

  pelvis: {
    shape: <ellipse cx="-1" cy="-1" rx="25" ry="24" />,
    detail: (
      <>
        <path
          fill={COLOR.fur}
          d="M2 -25C-14 -27 -26 -14 -26 -1C-26 9 -20 17 -14 20L-13 10L-6 4L-9 -4L0 -10L-3 -17Z"
        />
        <path
          fill={COLOR.dark}
          d="M-6 -25C-18 -22 -26 -12 -26 -1C-26 4 -25 8 -23 11L-19 3L-14 -1L-16 -9L-9 -14Z"
        />
      </>
    ),
  },

  spine: {
    shape: <path d={trunk(23, 24, BONE.spine)} />,
    detail: (
      <>
        <path
          fill={COLOR.fur}
          d="M-23 5L-24.5 -46L3 -46L-1 -37L5 -29L-2 -19L3 -9L-3 5Z"
        />
        <path
          fill={COLOR.dark}
          d="M-23 5L-24.5 -46L-7 -46L-11 -36L-6 -28L-13 -18L-8 -8L-12 5Z"
        />
      </>
    ),
  },

  chest: {
    shape: <ellipse cx="0" cy="-19" rx="27" ry="30" />,
    detail: (
      <>
        <path
          fill={COLOR.fur}
          d="M4 11C-14 12 -24 4 -26.5 -12L-15 -13L-8 -9L-2 -12L5 -4Z"
        />
        <path
          fill={COLOR.dark}
          d="M-9 9C-18 6 -25 -2 -26.5 -12L-15 -13L-11 -4L-14 1Z"
        />
        <path
          fill={COLOR.dark}
          d="M-27 -20C-26.6 -26 -25 -32 -22 -37C-13 -34 -4 -27 2 -14L7 -2L0 -7C-6 -15 -15 -20 -27 -20Z"
        />
        <path {...tuft} d="M12 -30L17 -22L20 -29M10 -14L15 -5L20 -13" />
      </>
    ),
  },

  neck: {
    shape: <path d="M-24 14C-25 2 -17 -6 -17 -20L16 -20C17 -8 26 -2 28 12Z" />,
    detail: (
      <path {...tuft} d="M-15 -4L-10 4L-7 -5M-4 2L1 10L5 1M9 -4L14 4L17 -4" />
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
          d="M-22 -65C-14 -71 -3 -74 8 -73C22 -72 31 -64 35.5 -53L31 -49C33 -41 28 -33 21 -31L15 -26L10 -31L3 -27L-1 -34L-11 -33L-10 -41L-21 -44L-17 -51L-26 -58Z"
        />
        <path
          fill={COLOR.mask}
          d="M13 -47C6 -48 -4 -54 -12 -63L-21 -58C-15 -48 -4 -39 11 -37Z"
        />
        <ellipse
          cx="22"
          cy="-60"
          rx="6"
          ry="3.2"
          fill={COLOR.snow}
          transform="rotate(20 22 -60)"
        />
        <path {...tuft} d="M-20 -26L-13 -19L-12 -28M-16 -11L-9 -5L-6 -14" />
      </>
    ),
  },
}

const FRONT: Partial<Record<BoneId, BoneArt>> = {
  ...arms('L', false),
  ...arms('R', false),
  ...legs('L', false, 'front'),
  ...legs('R', false, 'front'),
  tail: tail('translate(20 0) rotate(-26) scale(-1 1)'),

  pelvis: {
    shape: <ellipse cx="0" cy="0" rx="31" ry="25" />,
    detail: mirrored(
      <path
        fill={COLOR.fur}
        d="M-30 -8C-32 0 -30 8 -26 13L-26 5L-23 0L-28 -4Z"
      />,
    ),
  },

  spine: {
    shape: <path d={trunk(27, 28, BONE.spine)} />,
    detail: mirrored(
      <path
        fill={COLOR.fur}
        d="M-27 2L-28 -42L-23 -36L-25 -28L-21 -20L-25 -12L-22 -5L-25 2Z"
      />,
    ),
  },

  chest: {
    shape: <ellipse cx="0" cy="-18" rx="35" ry="30" />,
    detail: (
      <path {...tuft} d="M-12 -12L-6 -3L0 -11L6 -3L12 -12M-6 4L0 11L6 4" />
    ),
  },

  neck: {
    shape: <path d="M-34 12C-32 2 -24 -4 -22 -18L22 -18C24 -4 32 2 34 12Z" />,
    detail: (
      <path
        {...tuft}
        d="M-23 -2L-19 7L-14 0L-9 9L-4 2L0 10L4 2L9 9L14 0L19 7L23 -2"
      />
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
              d="M-4.5 -75.5C-28 -75 -45 -57 -42.5 -33L-38 -28L-33 -31L-28 -25L-23 -28C-17 -26 -11 -29 -9 -34C-6 -40 -7 -47 -5.5 -51L-3.5 -57Z"
            />
            <path
              fill={COLOR.mask}
              d="M-24 -45C-31 -46 -37 -52 -40.5 -57C-43 -51 -43.8 -45 -43.5 -40C-37 -36 -31 -34 -25 -35Z"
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
