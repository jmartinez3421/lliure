import type { SceneProp } from '@/domain/mascot/types'
import { GROUND_Y } from '@/domain/mascot/skeleton'
import { COLOR } from './art'

const solid = {
  fill: 'var(--surface-tertiary)',
  stroke: 'var(--field-border)',
  strokeWidth: 3,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const

/** Lo que queda detrás de Floki. */
export function SceneBack({ scene }: { scene: readonly SceneProp[] }) {
  return (
    <g data-scene>
      {scene.map((prop, index) => {
        switch (prop.kind) {
          case 'wall':
            return (
              <g key={index}>
                <rect
                  x={prop.facing === 'left' ? prop.x : prop.x - 60}
                  y="-10"
                  width="60"
                  height={GROUND_Y + 10}
                  fill="var(--surface-tertiary)"
                />
                <path {...solid} d={`M${prop.x} -10V${GROUND_Y}`} />
              </g>
            )
          case 'box':
            return (
              <rect
                key={index}
                {...solid}
                x={prop.x}
                y={prop.y}
                width={prop.w}
                height={prop.h}
                rx="8"
              />
            )
          case 'chair':
            return (
              <g key={index} {...solid}>
                <path
                  fill="none"
                  strokeWidth="7"
                  d={`M${prop.x + 6} ${prop.y + 6}V${GROUND_Y - 4}M${prop.x + 74} ${prop.y + 6}V${GROUND_Y - 4}M${prop.x + 4} ${prop.y}V${prop.y - 84}`}
                />
                <rect x={prop.x} y={prop.y} width="82" height="12" rx="6" />
              </g>
            )
          case 'bar':
            return (
              <path
                key={index}
                {...solid}
                strokeWidth="9"
                d={`M60 ${prop.y}H340`}
              />
            )
          case 'ball':
            return (
              <circle
                key={index}
                cx={prop.x}
                cy={prop.y}
                r={prop.r}
                fill={COLOR.gold}
                stroke={COLOR.line}
                strokeWidth="2.5"
              />
            )
          default:
            return null
        }
      })}
    </g>
  )
}

/** Peso en la mano, en coordenadas de la pata. */
export function Weight({ kind }: { kind: 'dumbbell' | 'kettlebell' }) {
  const metal = {
    fill: 'var(--field-border)',
    stroke: COLOR.line,
    strokeWidth: 2.5,
  } as const
  return kind === 'dumbbell' ? (
    <g {...metal}>
      <rect x="-17" y="5" width="34" height="6" rx="3" />
      <rect x="-23" y="-3" width="10" height="22" rx="4" />
      <rect x="13" y="-3" width="10" height="22" rx="4" />
    </g>
  ) : (
    <g {...metal}>
      <path fill="none" strokeWidth="5" d="M-8 22V8Q0 0 8 8V22" />
      <circle cy="31" r="14" />
    </g>
  )
}
