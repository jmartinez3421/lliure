import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { exercises, exercisesById } from '@/content'
import type { CustomExercise } from '@/domain/exercise/custom'
import type { Exercise } from '@/domain/exercise/types'
import { ExerciseCatalogContext } from './exerciseCatalog'
import { useRepositoriesOrNull } from './persistence'

/** Carga los ejercicios propios y expone el catálogo combinado. */
export function ExerciseCatalogProvider({
  children,
}: {
  children: ReactNode
}) {
  const repositories = useRepositoriesOrNull()
  const [custom, setCustom] = useState<CustomExercise[]>([])
  const [loaded, setLoaded] = useState(false)
  const loading = Boolean(repositories) && !loaded

  const reload = useCallback(async () => {
    if (!repositories) {
      setCustom([])
      setLoaded(true)
      return
    }
    setLoaded(false)
    try {
      setCustom(await repositories.exercises.listCustom())
    } catch {
      setCustom([])
    } finally {
      setLoaded(true)
    }
  }, [repositories])

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.exercises
      .listCustom()
      .then((list) => {
        if (active) {
          setCustom(list)
          setLoaded(true)
        }
      })
      .catch(() => {
        if (active) {
          setCustom([])
          setLoaded(true)
        }
      })
    return () => {
      active = false
    }
  }, [repositories])

  const value = useMemo(() => {
    const byId = new Map<string, Exercise>(exercisesById)
    for (const exercise of custom) {
      byId.set(exercise.id, exercise)
    }
    const customIds = new Set(custom.map((exercise) => exercise.id))
    return {
      exercises: [...exercises, ...custom],
      byId,
      custom,
      isCustom: (id: string) => customIds.has(id),
      loading,
      reload,
    }
  }, [custom, loading, reload])

  return (
    <ExerciseCatalogContext.Provider value={value}>
      {children}
    </ExerciseCatalogContext.Provider>
  )
}
