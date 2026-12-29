import type { Exercise } from '../../domain/exercise/types'
import { advancedExercises } from './advanced-exercises'
import { ankleExercises } from './ankle'
import { breathingExercises } from './breathing'
import { evidenceBasedExercises } from './evidence-based'
import { hipExercises } from './hip'
import { kneeExercises } from './knee'
import { multisportAnkleExercises } from './multisport-ankle'
import { multisportDynamicExercises } from './multisport-dynamic'
import { multisportHipExercises } from './multisport-hip'
import { multisportShoulderExercises } from './multisport-shoulder'
import { multisportSpineExercises } from './multisport-spine'
import { multisportWristExercises } from './multisport-wrist'
import { MOBILITY } from './mobility'
import { neckExercises } from './neck'
import { p2Exercises } from './p2-exercises'
import { shoulderExercises } from './shoulder'
import { stretchExercises } from './stretches'
import { thoracicExercises } from './thoracic'
import { wristExercises } from './wrist'

const catalog: Exercise[] = [
  ...ankleExercises,
  ...hipExercises,
  ...thoracicExercises,
  ...shoulderExercises,
  ...wristExercises,
  ...neckExercises,
  ...kneeExercises,
  ...breathingExercises,
  ...multisportAnkleExercises,
  ...multisportHipExercises,
  ...multisportSpineExercises,
  ...multisportShoulderExercises,
  ...multisportWristExercises,
  ...multisportDynamicExercises,
  ...evidenceBasedExercises,
  ...advancedExercises,
  ...p2Exercises,
  ...stretchExercises,
]

export const exercises: Exercise[] = catalog.map((exercise) => {
  const mobility = MOBILITY[exercise.id]
  return mobility ? { ...exercise, mobility } : exercise
})

export const exercisesById: Map<string, Exercise> = new Map(
  exercises.map((exercise) => [exercise.id, exercise]),
)

/**
 * Slugs sin recurso visual (imagen/vídeo). Se exponen para saber qué assets
 * faltan sin recorrer el contenido entero (Fase 5).
 */
export const missingExerciseMedia: string[] = exercises
  .filter((exercise) => exercise.media.length === 0)
  .map((exercise) => exercise.slug)
