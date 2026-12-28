import type { Exercise } from '../../domain/exercise/types'
import type { WolfAnimationClip } from '../../domain/mascot/types'
import type { BodyRegion, Method } from '../../domain/shared/taxonomy'

/** Movimiento de referencia por región: [mantenido, en movimiento]. */
const GENERIC: Record<BodyRegion, readonly [held: string, moving: string]> = {
  'ankle-foot': ['gastrocnemius-stretch', 'controlled-calf-raise'],
  knee: ['split-squat-isometric', 'reverse-nordic'],
  'hip-adductors': ['hamstring-hinge-stretch', 'hip-cars'],
  'thoracic-spine': ['wall-thoracic-extension', 'cat-camel'],
  'shoulder-scapula': ['cross-body-posterior-shoulder-stretch', 'shoulder-car'],
  'wrist-elbow': ['wrist-flexor-stretch', 'wrist-car'],
  neck: ['upper-trap-stretch', 'cervical-rotation'],
  'full-body': ['pallof-press-hold', 'bird-dog-reach'],
}

const HELD: readonly Method[] = ['static', 'pnf', 'isometric', 'loaded-stretch']

export type ExerciseAnimation = {
  clip: WolfAnimationClip
  /** El movimiento es orientativo: no es exactamente ese ejercicio. */
  generic: boolean
}

/** La de un bloque genérico: siempre orientativa. Los antiguos no la declaran. */
export function clipForBlock(
  demo: string,
  clips: readonly WolfAnimationClip[],
): ExerciseAnimation | undefined {
  const clip = clips.find(({ id }) => id === demo)
  return clip && { clip, generic: true }
}

/** La animación de un ejercicio; los propios usan la de su región principal. */
export function clipForExercise(
  exercise: Pick<Exercise, 'id' | 'regions' | 'methods'>,
  clips: readonly WolfAnimationClip[],
): ExerciseAnimation {
  const find = (id: string) => clips.find((clip) => clip.id === id)
  const own = find(exercise.id)
  if (own) return { clip: own, generic: false }

  const method = exercise.methods[0]
  const [held, moving] = GENERIC[exercise.regions[0] ?? 'full-body']
  const id =
    method === 'breathing'
      ? 'breathing-360'
      : method && HELD.includes(method)
        ? held
        : moving
  return { clip: find(id)!, generic: true }
}
