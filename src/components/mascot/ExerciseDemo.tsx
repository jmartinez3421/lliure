import { useTranslation } from 'react-i18next'
import type { Exercise } from '@/domain/exercise/types'
import { useExerciseAnimation } from '@/hooks/useExerciseAnimation'
import { Floki3d } from '@/components/mascot3d/Floki3d'
import { WolfAnimation } from './WolfAnimation'

type ExerciseDemoProps = {
  /** Un ejercicio o, en un bloque genérico, el id de su clip. */
  exercise: Exercise | string
  /** Lado que trabaja; los clips están dibujados para el derecho. */
  side?: 'left' | 'right'
  paused?: boolean
  className?: string
}

/**
 * Floki haciendo un ejercicio. Es un apoyo visual: las instrucciones escritas
 * dicen lo mismo, así que el dibujo no se anuncia.
 */
export function ExerciseDemo({
  exercise,
  side,
  paused,
  className = '',
}: ExerciseDemoProps) {
  const { t } = useTranslation()
  const animation = useExerciseAnimation(exercise)
  const drawing = animation ? (
    <WolfAnimation
      key={animation.clip.id}
      clip={animation.clip}
      mirror={side === 'left'}
      paused={paused}
      showHighlights
      className="h-full w-full"
    />
  ) : null
  return (
    <figure className={`flex flex-col items-center gap-1 ${className}`}>
      <div className="aspect-square h-full min-h-0 overflow-hidden rounded-3xl bg-surface">
        {animation ? (
          animation.clip.depth ? (
            <Floki3d
              clip={animation.clip}
              mirror={side === 'left'}
              paused={paused}
              className="h-full w-full"
              fallback={drawing}
            />
          ) : (
            drawing
          )
        ) : null}
      </div>
      {animation?.generic ? (
        <figcaption className="text-xs text-muted">
          {t('mascot.generic')}
        </figcaption>
      ) : null}
    </figure>
  )
}
