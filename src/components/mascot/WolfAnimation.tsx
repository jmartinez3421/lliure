import type { WolfAnimationClip, WolfOutfit } from '@/domain/mascot/types'
import { useWolfAnimation } from './useWolfAnimation'
import { WolfRig } from './WolfRig'

type WolfAnimationProps = {
  clip: WolfAnimationClip
  paused?: boolean
  /** Punto del ciclo (0..1) marcado desde fuera, p. ej. la respiración. */
  progress?: number
  onEnd?: () => void
  outfit?: WolfOutfit
  mirror?: boolean
  /** Marca las zonas que trabaja el clip. */
  showHighlights?: boolean
  label?: string
  className?: string
}

/** Floki en movimiento. */
export function WolfAnimation({
  clip,
  paused,
  progress,
  onEnd,
  showHighlights = false,
  ...rig
}: WolfAnimationProps) {
  const { ref, frame } = useWolfAnimation(clip, { paused, progress, onEnd })
  return (
    <WolfRig
      ref={ref}
      view={clip.view}
      scene={clip.scene}
      camera={clip.camera}
      armsOver={clip.rig?.armsOver}
      joints={frame.joints}
      expression={frame.expression}
      highlight={showHighlights ? clip.highlightJoints : undefined}
      {...rig}
    />
  )
}
