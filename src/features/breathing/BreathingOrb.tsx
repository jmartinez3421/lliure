import { useReducedMotionConfig } from 'framer-motion'
import type { BreathPhase } from '@/domain/breathing/types'

type BreathingOrbProps = {
  phase: BreathPhase | undefined
  durationMs: number
  active: boolean
}

/** Escala objetivo por fase: crece al inhalar y baja al exhalar. */
const PHASE_SCALE: Record<BreathPhase, number> = {
  inhale: 1,
  'hold-in': 1,
  exhale: 0.62,
  'hold-out': 0.62,
}

/**
 * Orbe que sigue el ritmo de la respiración. El tamaño transiciona con la
 * duración de la fase y el color toma el tono de la fase actual
 * (`--breath-tone`). Con movimiento reducido (sistema o Ajustes) se desactiva el tamaño.
 */
export function BreathingOrb({ phase, durationMs, active }: BreathingOrbProps) {
  const reduced = useReducedMotionConfig()
  const scale = phase ? PHASE_SCALE[phase] : 0.62
  const transformDuration = reduced || !active ? 0 : durationMs

  return (
    <div
      aria-hidden="true"
      className="relative flex h-48 w-48 items-center justify-center"
    >
      <span
        className="absolute inset-0 rounded-full transition-colors"
        style={{
          backgroundColor:
            'color-mix(in oklab, var(--breath-tone) 18%, transparent)',
          transitionDuration: '600ms',
        }}
      />
      <span
        className="absolute inset-2 rounded-full"
        style={{
          backgroundColor: 'var(--breath-tone)',
          transform: `scale(${scale})`,
          transitionProperty: 'background-color, transform',
          transitionTimingFunction: 'ease-in-out',
          transitionDuration: `600ms, ${transformDuration}ms`,
        }}
      />
    </div>
  )
}
