import { COLOR } from './art'
import type { WolfExpression, WolfView } from '@/domain/mascot/types'

type EyeShape =
  'open' | 'half' | 'heavy' | 'closed' | 'happy' | 'squint-in' | 'squint-out'

const stroke = {
  fill: 'none',
  stroke: COLOR.line,
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const LINES: Partial<Record<EyeShape, string>> = {
  closed: 'M-8 -1Q0 6 8 -1',
  happy: 'M-8 3Q0 -8 8 3',
  'squint-in': 'M-7 -5L5 0L-7 5',
  'squint-out': 'M7 -5L-5 0L7 5',
}

function Eye({ x, y, shape }: { x: number; y: number; shape: EyeShape }) {
  const line = LINES[shape]
  if (line) {
    return <path {...stroke} d={line} transform={`translate(${x} ${y})`} />
  }
  // El párpado tapa la parte alta del ojo; su borde marca la mirada.
  const lid = shape === 'half' ? -3 : shape === 'heavy' ? 1 : undefined
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="9" ry="8.5" fill={COLOR.line} />
      <circle r="6.5" fill={COLOR.eye} />
      <circle cx="0.5" r="3.2" fill={COLOR.line} />
      <circle cx="2.5" cy="-2" r="1.5" fill={COLOR.snow} />
      {lid !== undefined ? (
        <>
          <path fill={COLOR.fur} d={`M-10 ${lid}C-11 -13 11 -13 10 ${lid}Z`} />
          <path {...stroke} d={`M-10 ${lid}H10`} />
        </>
      ) : null}
    </g>
  )
}

type Face = {
  /** Ojo derecho e izquierdo de Floki (en pantalla, izquierda y derecha). */
  eyes: readonly [EyeShape, EyeShape]
  /** Cejas de frente; de perfil se usa la segunda. */
  brows?: readonly [string, string]
  mouth: 'smirk' | 'flat' | 'soft' | 'teeth' | 'howl'
}

const FACES: Record<WolfExpression, Face> = {
  'smirk-rebel': {
    eyes: ['half', 'half'],
    brows: ['M-9 -11L8 -8', 'M-8 -11Q1 -19 9 -14'],
    mouth: 'smirk',
  },
  focused: {
    eyes: ['open', 'open'],
    brows: ['M-9 -13L8 -8', 'M-8 -8L9 -13'],
    mouth: 'flat',
  },
  'zen-closed': { eyes: ['closed', 'closed'], mouth: 'soft' },
  effort: {
    eyes: ['squint-in', 'squint-out'],
    brows: ['M-9 -14L8 -9', 'M-8 -9L9 -14'],
    mouth: 'teeth',
  },
  'howl-happy': { eyes: ['happy', 'happy'], mouth: 'howl' },
  sleepy: { eyes: ['heavy', 'heavy'], mouth: 'flat' },
  wink: {
    eyes: ['happy', 'open'],
    brows: ['M-9 -10L8 -8', 'M-8 -13Q1 -20 9 -15'],
    mouth: 'smirk',
  },
}

const MOUTH = {
  front: {
    smirk: 'M0 -18V-15M-9 -14Q-4 -10 0 -15Q7 -7 17 -17',
    flat: 'M0 -18V-14M-8 -12Q0 -15 8 -12',
    soft: 'M0 -18V-15M-9 -15Q-4 -10 0 -15Q4 -10 9 -15',
  },
  side: {
    smirk: 'M56 -20Q46 -13 34 -18Q30 -20 30 -25',
    flat: 'M57 -20Q46 -16 35 -18',
    soft: 'M56 -20Q46 -14 35 -20',
  },
} as const

function Mouth({ view, kind }: { view: WolfView; kind: Face['mouth'] }) {
  const front = view === 'front'
  if (kind === 'teeth') {
    return front ? (
      <g>
        <rect
          x="-11"
          y="-15"
          width="22"
          height="9"
          rx="4"
          fill={COLOR.snow}
          stroke={COLOR.line}
          strokeWidth="2.5"
        />
        <path {...stroke} strokeWidth="1.5" d="M-4 -15V-6M4 -15V-6" />
      </g>
    ) : (
      <g>
        <path
          d="M56 -21L34 -20Q34 -11 42 -11Q52 -13 56 -21Z"
          fill={COLOR.snow}
          stroke={COLOR.line}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path {...stroke} strokeWidth="1.5" d="M42 -20V-12M49 -20V-14" />
      </g>
    )
  }
  if (kind === 'howl') {
    return (
      <g>
        <path
          d={
            front
              ? 'M-10 -16Q0 -20 10 -16Q9 -1 0 -1Q-9 -1 -10 -16Z'
              : 'M57 -21L33 -20Q34 -4 45 -5Q54 -8 57 -21Z'
          }
          fill={COLOR.line}
        />
        <path
          d={
            front
              ? 'M-6 -9Q0 -12 6 -9L5.5 3Q5 10 0 10Q-5 10 -5.5 3Z'
              : 'M37 -12Q44 -16 52 -13L50 1Q48 9 42 7Q37 4 37 -12Z'
          }
          fill={COLOR.tongue}
          stroke={COLOR.line}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          {...stroke}
          strokeWidth="1.5"
          d={front ? 'M0 -6V3' : 'M45 -9L44 0'}
        />
      </g>
    )
  }
  return <path {...stroke} strokeWidth="2.5" d={MOUTH[view][kind]} />
}

/** Cara de Floki en coordenadas de la cabeza. */
export function WolfFace({
  view,
  expression,
}: {
  view: WolfView
  expression: WolfExpression
}) {
  const face = FACES[expression]
  const front = view === 'front'
  const eyes = front
    ? [
        { x: -17, y: -40, index: 0 as const },
        { x: 17, y: -40, index: 1 as const },
      ]
    : [{ x: 20, y: -42, index: 1 as const }]
  return (
    <g data-expression={expression}>
      {eyes.map(({ x, y, index }) => (
        <g key={index}>
          <Eye x={x} y={y} shape={face.eyes[index]} />
          {face.brows ? (
            <path
              {...stroke}
              strokeWidth="3.5"
              d={face.brows[index]}
              transform={`translate(${x} ${y})`}
            />
          ) : null}
        </g>
      ))}
      <path
        fill={COLOR.line}
        d={
          front
            ? 'M-10 -28Q0 -33 10 -28Q10 -19 0 -17Q-10 -19 -10 -28Z'
            : 'M53 -42Q65 -41 67 -32Q63 -25 57 -28Q51 -32 53 -42Z'
        }
      />
      <Mouth view={view} kind={face.mouth} />
    </g>
  )
}
