import type { Exercise } from '../../domain/exercise/types'
import { ankleExercises } from './ankle'
import { breathingExercises } from './breathing'
import { hipExercises } from './hip'
import { kneeExercises } from './knee'
import { neckExercises } from './neck'
import { shoulderExercises } from './shoulder'
import { thoracicExercises } from './thoracic'
import { wristExercises } from './wrist'

export const exercises: Exercise[] = [
  ...ankleExercises,
  ...hipExercises,
  ...thoracicExercises,
  ...shoulderExercises,
  ...wristExercises,
  ...neckExercises,
  ...kneeExercises,
  ...breathingExercises,
]

export const exercisesById: Map<string, Exercise> = new Map(
  exercises.map((exercise) => [exercise.id, exercise]),
)
