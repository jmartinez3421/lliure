import { useEffect, useMemo, useState } from 'react'
import type { ExerciseAnimation } from '@/content/animations/select'
import type { Exercise } from '@/domain/exercise/types'

type Library = {
  select: (subject: Exercise | string) => ExerciseAnimation | undefined
}

let library: Promise<Library> | undefined

/** Las animaciones viajan en su propio archivo: se piden al necesitarlas. */
function loadLibrary(): Promise<Library> {
  library ??= Promise.all([
    import('@/content/animations'),
    import('@/content/animations/select'),
  ]).then(
    ([{ blockClips, exerciseClips }, { clipForBlock, clipForExercise }]) => ({
      select: (subject) =>
        typeof subject === 'string'
          ? clipForBlock(subject, [...blockClips, ...exerciseClips])
          : clipForExercise(subject, exerciseClips),
    }),
    (error: unknown) => {
      // Permite reintentar en la próxima visita.
      library = undefined
      throw error
    },
  )
  return library
}

/** La animación de un ejercicio o, con el id de su clip, la de un bloque. */
export function useExerciseAnimation(
  subject: Exercise | string | undefined,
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
    () => (loaded && subject ? loaded.select(subject) : undefined),
    [loaded, subject],
  )
}
