import { useReducedMotionConfig } from 'framer-motion'
import { useEffect, useMemo, useRef } from 'react'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import type { WolfAnimationClip, WolfOutfit } from '@/domain/mascot/types'
import { openStage } from './open-stage'
import { isDressed, keepPhoto, ownPhoto, photoFor } from './photos'
import { TurnButton } from './TurnButton'
import { useSeat } from './useSeat'

export type FlokiProps = {
  clip: WolfAnimationClip
  outfit?: WolfOutfit
  paused?: boolean
  /** Punto del ciclo consultado en cada fotograma (respiración). */
  progressAt?: () => number
  onEnd?: () => void
  /** Al cambiar, el movimiento vuelve a empezar. */
  take?: number
  turnable?: boolean
  /** Está sobre un bloque de color. */
  onTone?: boolean
  /** Se prueba algo que no es suyo: no se guarda foto. */
  trying?: boolean
  /** Siempre foto: avisos pequeños. */
  photo?: boolean
  /** 30 imágenes por segundo: sesiones largas. */
  calm?: boolean
  className?: string
}

/** Lado de la foto que guarda el aparato: nítida sin pesar. */
const PHOTO = 480

/**
 * Floki en cualquier pantalla. En vivo si se puede; mientras carga, tapado por
 * otra pantalla o sin gráfica, una foto del mismo modelo. Es decorativo: lo que
 * cuenta está siempre en el texto.
 */
export function Floki(props: FlokiProps) {
  const { clip, outfit, paused, progressAt, onEnd, take, className } = props
  // Versiones sin 3D: el dibujo de siempre.
  return openStage ? (
    <ModelFloki {...props} />
  ) : (
    <WolfAnimation
      key={`${clip.id}/${take}`}
      clip={clip}
      outfit={outfit}
      paused={paused}
      progressAt={progressAt}
      onEnd={onEnd}
      className={className}
    />
  )
}

function ModelFloki({
  clip,
  outfit,
  paused = false,
  progressAt,
  onEnd,
  take,
  turnable = false,
  onTone = false,
  trying = false,
  photo = false,
  calm = false,
  className = '',
}: FlokiProps) {
  const still = useReducedMotionConfig() ?? false
  const ended = useRef(onEnd)
  useEffect(() => {
    ended.current = onEnd
  }, [onEnd])
  // El objeto de la ropa cambia en cada render; lo que lleva, no.
  const { neck, head, mat, aura } = outfit ?? {}
  const dressed = useMemo<WolfOutfit>(
    () => ({
      ...(neck && { neck }),
      ...(head && { head }),
      ...(mat && { mat }),
      ...(aura && { aura }),
    }),
    [neck, head, mat, aura],
  )
  const shot = useMemo(
    () => ({
      clip,
      outfit: dressed,
      paused,
      still,
      progressAt,
      take,
      turnable,
      calm,
      mirror: false,
      marks: false,
      floor: 'mat' as const,
      onEnd: () => ended.current?.(),
    }),
    [clip, dressed, paused, still, progressAt, take, turnable, calm],
  )
  const { host, phase, seat, stage } = useSeat(shot, {
    wanted: !photo,
    whenIdle: true,
  })
  const live = phase === 'live'

  // Sin movimiento a la vista, el final lo marca el reloj.
  const waiting = clip.loop === false && !progressAt && (!live || still)
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => ended.current?.(), clip.cycleDurationMs)
    return () => clearTimeout(timer)
  }, [waiting, clip, take])

  // Con ropa, la foto de la próxima vez la hace este aparato.
  useEffect(() => {
    // Un gesto dura poco: hacer la foto a la vez se notaría.
    const worth = !trying && clip.loop !== false && isDressed(dressed)
    if (!live || !worth || ownPhoto(clip.id, dressed)) return
    const timer = setTimeout(() => {
      const picture = stage.current?.snapshot(
        { ...shot, still: true, progressAt: undefined, floor: 'shade' },
        PHOTO,
      )
      if (picture) keepPhoto(clip.id, dressed, picture)
    }, 400)
    return () => clearTimeout(timer)
  }, [live, trying, clip, dressed, shot, stage])

  return (
    <div className={`relative aspect-square ${className}`}>
      <div
        ref={host}
        aria-hidden="true"
        className={`absolute inset-0 ${turnable ? 'touch-pan-y' : ''} ${live ? '' : 'invisible'}`}
      />
      {live ? null : (
        <img
          src={photoFor(clip.id, dressed)}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full"
        />
      )}
      {live && turnable ? (
        <TurnButton onTone={onTone} onTurn={() => seat.current?.turn()} />
      ) : null}
    </div>
  )
}
