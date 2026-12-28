import type { Exercise } from '../../domain/exercise/types'
import type { RoutineTemplate } from '../../domain/routine/types'
import type { WolfAnimationClip } from '../../domain/mascot/types'
import { clipIssues } from '../../domain/mascot/validate'
import { depthIssues } from '../../domain/mascot/validate3d'
import type { ContentIssue } from '../validation'

/** Cada ejercicio necesita una animación válida, y solo una. */
export function validateAnimations(
  exercises: readonly Exercise[],
  clips: readonly WolfAnimationClip[],
): ContentIssue[] {
  const issues: ContentIssue[] = []
  const add = (code: string, message: string, id: string) =>
    issues.push({ level: 'error', code, message, ref: `exercise:${id}` })

  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  const seen = new Set<string>()
  for (const clip of clips) {
    if (seen.has(clip.id)) {
      add('duplicate-animation', 'Animación repetida', clip.id)
    }
    seen.add(clip.id)
    const exercise = byId.get(clip.id)
    if (!exercise) {
      add('orphan-animation', 'Animación sin ejercicio', clip.id)
      continue
    }
    for (const issue of clipIssues(clip, exercise.regions)) {
      add('invalid-animation', `Animación: ${issue}`, clip.id)
    }
    if (!clip.depth) add('missing-depth', 'Falta la parte 3D', clip.id)
    for (const issue of depthIssues(clip)) {
      add('invalid-animation', `Animación 3D: ${issue}`, clip.id)
    }
  }
  for (const { id } of exercises) {
    if (!seen.has(id)) add('missing-animation', 'Falta la animación', id)
  }
  return issues
}

/** Los bloques genéricos también se ven: cada uno declara un clip que existe. */
export function validateBlockAnimations(
  routines: readonly Pick<RoutineTemplate, 'id' | 'items'>[],
  clips: readonly WolfAnimationClip[],
  own: readonly WolfAnimationClip[],
): ContentIssue[] {
  const known = new Set([...clips, ...own].map(({ id }) => id))
  const missing = routines.flatMap(({ id, items }) =>
    items.flatMap((item): ContentIssue[] =>
      item.kind === 'label' && !(item.demo && known.has(item.demo))
        ? [
            {
              level: 'error',
              code: 'missing-block-animation',
              message: `Bloque sin animación: ${item.label.es}`,
              ref: `routine:${id}`,
            },
          ]
        : [],
    ),
  )
  const broken = own.flatMap((clip) =>
    [
      ...clipIssues(clip),
      ...(clip.depth ? depthIssues(clip) : ['falta la parte 3D']),
    ].map((issue): ContentIssue => ({
      level: 'error',
      code: 'invalid-animation',
      message: `Animación: ${issue}`,
      ref: `block:${clip.id}`,
    })),
  )
  return [...missing, ...broken]
}
