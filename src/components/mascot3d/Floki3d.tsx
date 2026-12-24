import { useReducedMotionConfig } from 'framer-motion'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { photoFor } from './photos'
import { TurnButton } from './TurnButton'
import { useSeat } from './useSeat'

/** Con más espera, vale más ver el movimiento en dibujo que una foto quieta. */
const PATIENCE = 2500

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
 * Floki haciendo un ejercicio en 3D. Mientras carga se ve su foto; si tarda o no
 * se puede, sale `fallback`. Se gira arrastrando en horizontal o con el botón; en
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
  const loading = phase === 'loading'
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLate(true), PATIENCE)
    return () => clearTimeout(timer)
  }, [loading])
  const drawn = phase === 'off' || (loading && late)

  return (
    <div className={`relative ${className}`}>
      <span
        ref={host}
        aria-hidden="true"
        className={`absolute inset-0 touch-pan-y ${phase === 'off' || loading ? 'invisible' : ''}`}
      />
      {drawn ? fallback : null}
      {loading && !late ? (
        <img
          src={photoFor('floki-idle-rebel')}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full"
        />
      ) : null}
      {phase === 'live' ? (
        <TurnButton onTurn={() => seat.current?.turn()} />
      ) : null}
    </div>
  )
}
