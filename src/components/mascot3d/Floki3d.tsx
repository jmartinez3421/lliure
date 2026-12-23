import { useReducedMotionConfig } from 'framer-motion'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { TurnIcon } from '@/components/ui/icons'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { openStage } from './open-stage'
import { initialLevel } from './quality'
import type { Seat, SeatState, Shot } from './stage'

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
 * Floki en 3D. Mientras carga deja su hueco; si no se puede, sale `fallback`.
 * Se gira arrastrando en horizontal o con el botón; en vertical se desplaza la
 * página.
 */
export function Floki3d({
  clip,
  mirror = false,
  paused = false,
  className = '',
  fallback,
}: Floki3dProps) {
  const { t } = useTranslation()
  const still = useReducedMotionConfig() ?? false
  const [supported] = useState(
    () => openStage !== undefined && initialLevel() !== 'off',
  )
  const [phase, setPhase] = useState<'loading' | SeatState>(
    supported ? 'loading' : 'off',
  )
  const host = useRef<HTMLDivElement>(null)
  const seat = useRef<Seat | undefined>(undefined)
  const shot = useRef<Shot | undefined>(undefined)

  useLayoutEffect(() => {
    shot.current = {
      clip,
      mirror,
      paused,
      still,
      marks: true,
      turnable: true,
      floor: 'disc',
    }
    seat.current?.update(shot.current)
  }, [clip, mirror, paused, still])

  useEffect(() => {
    if (!supported || !openStage) return
    let gone = false
    openStage().then(
      (stage) => {
        if (gone || !host.current || !shot.current) return
        // Lo último que se pidió, aunque cambiara durante la carga.
        seat.current = stage.sit(host.current, shot.current, (state) => {
          if (!gone) setPhase(state)
        })
      },
      () => {
        if (!gone) setPhase('off')
      },
    )
    return () => {
      gone = true
      seat.current?.leave()
      seat.current = undefined
    }
  }, [supported])

  return (
    <div className={`relative ${className}`}>
      <div
        ref={host}
        aria-hidden="true"
        className={`absolute inset-0 touch-pan-y ${phase === 'off' ? 'invisible' : ''}`}
      />
      {phase === 'off' ? fallback : null}
      {phase === 'live' ? (
        <button
          type="button"
          aria-label={t('mascot.rotate')}
          onClick={() => seat.current?.turn()}
          className="absolute right-1 bottom-1 grid size-11 place-items-center rounded-full text-muted active:bg-surface-tertiary"
        >
          <TurnIcon className="size-6" />
        </button>
      ) : null}
    </div>
  )
}
