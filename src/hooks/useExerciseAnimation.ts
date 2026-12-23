import { useEffect, useMemo, useState } from 'react'
import type { ExerciseAnimation } from '@/content/animations/select'
import type { Exercise } from '@/domain/exercise/types'

type Library = {
  select: (exercise: Exercise) => ExerciseAnimation
}

let library: Promise<Library> | undefined

/** Las animaciones viajan en su propio archivo: se piden al necesitarlas. */
function loadLibrary(): Promise<Library> {
  library ??= Promise.all([
    import('@/content/animations'),
    import('@/content/animations/select'),
  ]).then(
    ([{ exerciseClips }, { clipForExercise }]) => ({
      select: (exercise) => clipForExercise(exercise, exerciseClips),
    }),
    (error: unknown) => {
      // Permite reintentar en la próxima visita.
      library = undefined
      throw error
    },
  )
  return library
}

export function useExerciseAnimation(
  exercise: Exercise | undefined,
): ExerciseAnimation | undefined {
  const [loaded, setLoaded] = useState<Library | undefined>(undefined)

  useEffect(() => {
    let active = true
    loadLibrary().then(
      (value) => {
        if (active) setLoaded(value)
      },
      // Sin animación, las instrucciones escritas siguen ahí.
      () => undefined,
    )
    return () => {
      active = false
    }
  }, [])

  return useMemo(
    () => (loaded && exercise ? loaded.select(exercise) : undefined),
    [loaded, exercise],
  )
}
