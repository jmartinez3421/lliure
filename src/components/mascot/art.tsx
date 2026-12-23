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
  fur: 'var(--floki-fur)',
  furFar: 'var(--floki-fur-far)',
  snow: 'var(--floki-snow)',
  snowFar: 'var(--floki-snow-far)',
  line: 'var(--floki-line)',
  eye: 'var(--floki-eye)',
  ear: 'var(--floki-ear)',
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

const arms = (key: 'L' | 'R', far: boolean) =>
  ({
    [`upperArm${key}`]: { shape: <path d={limb(13, 10, BONE.upperArm)} /> },
    [`forearm${key}`]: {
      shape: <path d={limb(10.5, 8, BONE.forearm)} />,
      detail: (
        <path
          fill={snow(far)}
          d={`M-8.6 ${BONE.forearm - 12}L-4 ${BONE.forearm - 18}L0 ${BONE.forearm - 11}L4 ${BONE.forearm - 18}L8.6 ${BONE.forearm - 12}L8 ${BONE.forearm + 2}L-8 ${BONE.forearm + 2}Z`}
        />
      ),
    },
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
    [`shin${key}`]: {
      shape: <path d={limb(12.5, 8.5, BONE.shin)} />,
      detail: (
        <path
          fill={snow(far)}
          d={`M-9.6 ${BONE.shin - 14}L-5 ${BONE.shin - 21}L0 ${BONE.shin - 13}L5 ${BONE.shin - 21}L9.6 ${BONE.shin - 14}L8.5 ${BONE.shin + 2}L-8.5 ${BONE.shin + 2}Z`}
        />
      ),
    },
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
const EAR_INNER = 'M-7 8C-7 -6 -3 -16 1 -23C6 -15 9 -5 8 8Z'

const ear = (tilt: number, far: boolean): BoneArt => ({
  shape: (
    <g transform={`rotate(${tilt})`}>
      <path d={EAR} />
    </g>
  ),
  detail: (
    <g transform={`rotate(${tilt})`}>
      <path d={EAR_INNER} fill={COLOR.ear} opacity={far ? 0.7 : 1} />
    </g>
  ),
})

const SIDE: Partial<Record<BoneId, BoneArt>> = {
  ...arms('L', true),
  ...arms('R', false),
  ...legs('L', true, 'side'),
  ...legs('R', false, 'side'),
  tail: {
    shape: (
      <path d="M8 -9C-10 -16 -32 -10 -46 6C-58 20 -58 38 -46 46C-46 34 -34 30 -20 22C-8 16 6 14 10 8Z" />
    ),
    detail: (
      <path
        fill={COLOR.snow}
        d="M-46 6C-58 20 -58 38 -46 46C-46 34 -34 30 -26 25L-32 18L-37 21L-38 11Z"
      />
    ),
  },
  pelvis: {
    shape: <ellipse cx="-1" cy="-1" rx="25" ry="24" />,
    detail: <ellipse cx="12" cy="-5" rx="11" ry="17" fill={COLOR.snow} />,
  },
  spine: {
    shape: <path d={trunk(23, 24, BONE.spine)} />,
    detail: (
      <path fill={COLOR.snow} d={`M3 4C1 -12 1 -26 4 -44L23 -42L22.5 4Z`} />
    ),
  },
  chest: {
    shape: <ellipse cx="0" cy="-19" rx="27" ry="30" />,
    detail: (
      <path
        fill={COLOR.snow}
        d="M3 9C2 -2 0 -10 2 -18L-3 -26L4 -29L1 -40L12 -44C22 -40 27 -30 27 -18C27 -6 24 4 18 9Z"
      />
    ),
  },
  neck: {
    shape: <path d="M-24 14C-25 2 -17 -6 -17 -20L16 -20C17 -8 26 -2 28 12Z" />,
    detail: (
      <path
        fill={COLOR.snow}
        d="M4 -18L16 -20C17 -8 26 -2 28 12L20 10L17 17L10 10L3 13L5 4L-1 0L5 -6Z"
      />
    ),
  },
  earL: ear(16, true),
  earR: ear(-10, false),
  head: {
    shape: (
      <>
        <path d={HEAD_SIDE} />
        <path d="M-6 -68C-8 -82 0 -92 14 -94C9 -89 9 -86 11 -83C17 -87 24 -87 29 -82C21 -80 20 -74 22 -66Z" />
      </>
    ),
    detail: (
      <>
        <path
          fill={COLOR.snow}
          d="M-10 4L-14 -5L-26 -1L-25 -13C-16 -14 -10 -20 -4 -27C4 -36 14 -31 22 -31C30 -31 36 -37 45 -38C52 -39 58 -36 62 -33C65 -28 63 -23 59 -21C50 -13 36 -6 22 -4L14 3L6 -2Z"
        />
        <ellipse
          cx="23"
          cy="-58"
          rx="6"
          ry="3.5"
          fill={COLOR.snow}
          transform="rotate(18 23 -58)"
        />
      </>
    ),
  },
}

const FRONT: Partial<Record<BoneId, BoneArt>> = {
  ...arms('L', false),
  ...arms('R', false),
  ...legs('L', false, 'front'),
  ...legs('R', false, 'front'),
  tail: {
    shape: (
      <path d="M-6 4C18 14 34 8 44 -8C52 -22 64 -26 74 -20C80 4 66 32 36 36C16 38 0 26 -8 14Z" />
    ),
    detail: (
      <path
        fill={COLOR.snow}
        d="M44 -8C52 -22 64 -26 74 -20C77 -8 75 4 69 14L62 6L58 14L52 2L46 6Z"
      />
    ),
  },
  pelvis: {
    shape: <ellipse cx="0" cy="0" rx="31" ry="25" />,
    detail: <ellipse cx="0" cy="-5" rx="17" ry="19" fill={COLOR.snow} />,
  },
  spine: {
    shape: <path d={trunk(27, 28, BONE.spine)} />,
    detail: <path d={trunk(16.5, 17, BONE.spine)} fill={COLOR.snow} />,
  },
  chest: {
    shape: <ellipse cx="0" cy="-18" rx="35" ry="30" />,
    detail: (
      <path
        fill={COLOR.snow}
        d="M-16 8C-17 -4 -22 -10 -20 -18L-26 -24L-18 -28L-19 -38L0 -46L19 -38L18 -28L26 -24L20 -18C22 -10 17 -4 16 8Z"
      />
    ),
  },
  neck: {
    shape: <path d="M-34 12C-32 2 -24 -4 -22 -18L22 -18C24 -4 32 2 34 12Z" />,
    detail: (
      <path
        fill={COLOR.snow}
        d="M-13 -16L13 -16C15 -6 19 -2 21 6L14 6L15 13L8 11L0 19L-8 11L-15 13L-14 6L-21 6C-19 -2 -15 -6 -13 -16Z"
      />
    ),
  },
  earL: ear(14, false),
  earR: ear(-14, false),
  head: {
    shape: (
      <>
        <path d={HEAD_FRONT} />
        <path d="M-14 -70C-14 -86 -2 -96 13 -96C8 -91 8 -88 10 -85C16 -89 24 -88 28 -83C20 -81 17 -76 17 -68Z" />
      </>
    ),
  },
  mask: {
    shape: null,
    detail: (
      <>
        <path
          fill={COLOR.snow}
          d="M0 1C-12 1 -22 -2 -29 -8L-43 -3L-39 -15C-38 -28 -30 -36 -18 -34C-9 -33 -4 -42 0 -54C4 -42 9 -33 18 -34C30 -36 38 -28 39 -15L43 -3L29 -8C22 -2 12 1 0 1Z"
        />
        {[-1, 1].map((sign) => (
          <ellipse
            key={sign}
            cx={sign * 16}
            cy="-57"
            rx="6.5"
            ry="3.5"
            fill={COLOR.snow}
            transform={`rotate(${sign * 14} ${sign * 16} -57)`}
          />
        ))}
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
