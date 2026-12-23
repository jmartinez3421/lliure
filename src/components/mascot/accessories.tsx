import type { ReactNode } from 'react'
import { COLOR } from './art'
import type { WolfView } from '@/domain/mascot/types'

const outline = {
  stroke: COLOR.line,
  strokeWidth: 2.5,
  strokeLinejoin: 'round',
} as const

/** Pañuelo, en coordenadas del cuello. */
const NECK: Record<string, Record<WolfView, ReactNode>> = {
  'red-bandana': {
    front: (
      <path
        {...outline}
        fill={COLOR.red}
        d="M-27 -8Q0 6 27 -8L28 3Q14 9 0 32Q-14 9 -28 3Z"
      />
    ),
    side: (
      <path
        {...outline}
        fill={COLOR.red}
        d="M-20 -7Q4 4 23 -11L31 6Q29 18 33 27Q8 24 -25 9Z"
      />
    ),
  },
}

/** Cinta y gafas, en coordenadas de la cabeza. */
const HEAD: Record<string, Record<WolfView, ReactNode>> = {
  'rebel-headband': {
    front: (
      <path
        {...outline}
        fill={COLOR.red}
        d="M-39 -56Q0 -76 39 -56L42 -46Q0 -66 -42 -46Z"
      />
    ),
    side: (
      <path
        {...outline}
        fill={COLOR.red}
        d="M-28 -50Q4 -68 34 -58L37 -49Q6 -58 -31 -40L-48 -34L-42 -44L-52 -50Z"
      />
    ),
  },
  'blizzard-goggles': {
    front: (
      <g {...outline}>
        <path
          fill={COLOR.line}
          d="M-39 -58Q0 -78 39 -58L41 -51Q0 -70 -41 -51Z"
        />
        <rect
          x="-28"
          y="-76"
          width="56"
          height="19"
          rx="9.5"
          fill={COLOR.lens}
        />
        <path
          fill="none"
          stroke={COLOR.snow}
          d="M-18 -70L-12 -64M-9 -71L-3 -65"
        />
      </g>
    ),
    side: (
      <g {...outline}>
        <path
          fill={COLOR.line}
          d="M-28 -52Q-4 -68 16 -67L16 -59Q-6 -58 -30 -44Z"
        />
        <path
          fill={COLOR.lens}
          d="M12 -72Q28 -76 38 -62Q40 -54 34 -52Q22 -58 13 -57Q8 -64 12 -72Z"
        />
        <path fill="none" stroke={COLOR.snow} d="M20 -68L26 -61" />
      </g>
    ),
  },
}

export function NeckAccessory({ id, view }: { id: string; view: WolfView }) {
  const art = NECK[id]?.[view]
  return art ? <g data-accessory={id}>{art}</g> : null
}

export function HeadAccessory({ id, view }: { id: string; view: WolfView }) {
  const art = HEAD[id]?.[view]
  return art ? <g data-accessory={id}>{art}</g> : null
}

/** Aura detrás del cuerpo, centrada en el pecho. */
export function Aura({ id }: { id: string }) {
  if (id !== 'aurora-aura') return null
  return (
    <g data-accessory={id} fill="var(--wellness-aurora)">
      <circle r="138" opacity="0.1" />
      <circle r="112" opacity="0.12" />
      <circle r="86" opacity="0.14" />
    </g>
  )
}
