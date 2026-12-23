import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { openStage } from './open-stage'
import { initialLevel } from './quality'
import type { Seat, SeatState, Shot, Stage } from './stage'

type Options = {
  /** `false`: no se pide el escenario. */
  wanted?: boolean
  /** Espera a que la pantalla esté pintada. */
  whenIdle?: boolean
}

const idle = (task: () => void): (() => void) => {
  if (typeof requestIdleCallback === 'undefined') {
    const timer = setTimeout(task, 1)
    return () => clearTimeout(timer)
  }
  const handle = requestIdleCallback(task, { timeout: 1000 })
  return () => cancelIdleCallback(handle)
}

/** Un sitio en el escenario 3D para lo que pida `shot`. */
export function useSeat(
  shot: Shot,
  { wanted = true, whenIdle = false }: Options = {},
): {
  host: RefObject<HTMLDivElement | null>
  phase: 'loading' | SeatState
  seat: RefObject<Seat | undefined>
  stage: RefObject<Stage | undefined>
} {
  const [supported] = useState(
    () => wanted && openStage !== undefined && initialLevel() !== 'off',
  )
  const [phase, setPhase] = useState<'loading' | SeatState>(
    supported ? 'loading' : 'off',
  )
  const host = useRef<HTMLDivElement>(null)
  const seat = useRef<Seat | undefined>(undefined)
  const stage = useRef<Stage | undefined>(undefined)
  const latest = useRef(shot)

  // `shot` se crea en cada render: el escenario solo reacciona a lo que cambia.
  useLayoutEffect(() => {
    latest.current = shot
    seat.current?.update(shot)
  }, [shot])

  useEffect(() => {
    if (!supported || !openStage) return
    const open = openStage
    let gone = false
    const start = () =>
      open().then(
        (opened) => {
          if (gone || !host.current) return
          stage.current = opened
          // Lo último que se pidió, aunque cambiara durante la carga.
          seat.current = opened.sit(host.current, latest.current, (state) => {
            if (!gone) setPhase(state)
          })
        },
        () => {
          if (!gone) setPhase('off')
        },
      )
    const cancel = whenIdle ? idle(() => void start()) : undefined
    if (!whenIdle) void start()
    return () => {
      gone = true
      cancel?.()
      seat.current?.leave()
      seat.current = undefined
    }
  }, [supported, whenIdle])

  return { host, phase, seat, stage }
}
