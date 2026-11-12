import { createContext, useContext } from 'react'
import { exercises, exercisesById } from '@/content'
import type { CustomExercise } from '@/domain/exercise/custom'
import type { Exercise } from '@/domain/exercise/types'

export type ExerciseCatalogValue = {
  exercises: Exercise[]
  byId: ReadonlyMap<string, Exercise>
  custom: CustomExercise[]
  isCustom: (id: string) => boolean
  loading: boolean
  reload: () => Promise<void>
}

/**
 * Catálogo de fábrica. Es el fallback cuando no hay provider (tests aislados,
 * persistencia no disponible) para que la UI nunca se quede sin ejercicios.
 */
const FACTORY_CATALOG: ExerciseCatalogValue = {
  exercises,
  byId: exercisesById,
  custom: [],
  isCustom: () => false,
  loading: false,
  reload: async () => undefined,
}

export const ExerciseCatalogContext =
  createContext<ExerciseCatalogValue | null>(null)

/** Catálogo combinado; tolerante a la ausencia del provider. */
export function useExerciseCatalog(): ExerciseCatalogValue {
  return useContext(ExerciseCatalogContext) ?? FACTORY_CATALOG
}
