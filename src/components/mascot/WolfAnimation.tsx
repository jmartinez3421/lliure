import type { WolfAnimationClip } from '@/domain/mascot/types'
import { useWolfAnimation } from './useWolfAnimation'
import { WolfRig } from './WolfRig'

type WolfAnimationProps = {
  clip: WolfAnimationClip
  paused?: boolean
  /** Punto del ciclo (0..1) marcado desde fuera. */
  progress?: number
  mirror?: boolean
  /** Marca las zonas que trabaja el clip. */
  showHighlights?: boolean
  className?: string
}

/** El dibujo animado de un ejercicio: respaldo donde no hay 3D. */
export function WolfAnimation({
  clip,
  paused,
  progress,
  showHighlights = false,
  ...rig
}: WolfAnimationProps) {
  const { ref, frame } = useWolfAnimation(clip, { paused, progress })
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
