import { useReducedMotionConfig } from 'framer-motion'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { applyPose } from './apply-pose'
import { sampleClip, type WolfFrame } from '@/domain/mascot/interpolate'
import type { WolfAnimationClip } from '@/domain/mascot/types'

type Options = {
  paused?: boolean
  /** Punto del ciclo (0..1) marcado desde fuera; sustituye al reloj. */
  progress?: number
  /** Igual que `progress`, pero consultado en cada fotograma. */
  progressAt?: () => number
  onEnd?: () => void
}

/**
 * Reproduce un clip sobre un `WolfRig`. Los huesos se mueven tocando el SVG; solo
 * la expresión pasa por React. Con movimiento reducido (sistema o Ajustes) se
 * queda en la pose más representativa.
 */
export function useWolfAnimation(
  clip: WolfAnimationClip,
  { paused = false, progress, progressAt, onEnd }: Options = {},
): { ref: RefObject<SVGSVGElement | null>; frame: WolfFrame } {
  const ref = useRef<SVGSVGElement>(null)
  const reduced = useReducedMotionConfig() ?? false
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  }, [onEnd])

  const progressAtRef = useRef(progressAt)
  useEffect(() => {
    progressAtRef.current = progressAt
  }, [progressAt])

  const still = reduced ? (clip.stillAt ?? 0) : (progress ?? 0)
  const frame = useMemo(() => sampleClip(clip, still), [clip, still])
  const [live, setLive] = useState<{
    clip: WolfAnimationClip
    expression: WolfFrame['expression']
  }>()

  // Un render del padre no debe devolver los huesos a la pose de partida.
  useLayoutEffect(() => {
    if (ref.current) applyPose(ref.current, frame.joints, clip.view, clip.scene)
  }, [clip, frame])

  const running = !reduced && !paused && progress === undefined
  const elapsed = useRef(0)
  useEffect(() => {
    elapsed.current = 0
  }, [clip])

  useEffect(() => {
    if (!running) return
    let previous: number | undefined
    let request = 0
    const step = (now: number) => {
      elapsed.current += previous === undefined ? 0 : now - previous
      previous = now
      const outside = progressAtRef.current?.()
      const at = outside ?? elapsed.current / clip.cycleDurationMs
      const next = sampleClip(clip, at)
      if (ref.current)
        applyPose(ref.current, next.joints, clip.view, clip.scene)
      setLive((current) =>
        current?.clip === clip && current.expression === next.expression
          ? current
          : { clip, expression: next.expression },
      )
      if (outside === undefined && clip.loop === false && at >= 1) {
        onEndRef.current?.()
        return
      }
      request = requestAnimationFrame(step)
    }
    request = requestAnimationFrame(step)
    return () => cancelAnimationFrame(request)
  }, [clip, running])

  const animated = progress === undefined && !reduced && live?.clip === clip
  return {
    ref,
    frame: animated ? { ...frame, expression: live.expression } : frame,
  }
}
