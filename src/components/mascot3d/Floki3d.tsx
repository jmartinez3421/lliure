import { useReducedMotionConfig } from 'framer-motion'
import { useMemo, type ReactNode } from 'react'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { TurnButton } from './TurnButton'
import { useSeat } from './useSeat'

type Floki3dProps = {
  /** Con parte 3D (`depth`). */
  clip: WolfAnimationClip
  mirror?: boolean
  paused?: boolean
  className?: string
  /** Lo que se enseña si el aparato no puede con el 3D. */
  fallback: ReactNode
}

/**
 * Floki haciendo un ejercicio en 3D. Mientras carga deja su hueco; si no se
 * puede, sale `fallback`. Se gira arrastrando en horizontal o con el botón; en
 * vertical se desplaza la página.
 */
export function Floki3d({
  clip,
  mirror = false,
  paused = false,
  className = '',
  fallback,
}: Floki3dProps) {
  const still = useReducedMotionConfig() ?? false
  const shot = useMemo(
    () => ({
      clip,
      mirror,
      paused,
      still,
      marks: true,
      turnable: true,
      floor: 'disc' as const,
    }),
    [clip, mirror, paused, still],
  )
  const { host, phase, seat } = useSeat(shot)

  return (
    <div className={`relative ${className}`}>
      <span
        ref={host}
        aria-hidden="true"
        className={`absolute inset-0 touch-pan-y ${phase === 'off' ? 'invisible' : ''}`}
      />
      {phase === 'off' ? fallback : null}
      {phase === 'live' ? (
        <TurnButton onTurn={() => seat.current?.turn()} />
      ) : null}
    </div>
  )
}
