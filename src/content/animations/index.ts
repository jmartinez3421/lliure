import type { WolfAnimationClip } from '../../domain/mascot/types'
import { ankleClips } from './ankle'
import { blockClips } from './blocks'
import { dynamicClips } from './dynamic'
import { hipClips } from './hips'
import { kneeClips } from './knees'
import { shoulderClips } from './shoulders'
import { spineClips } from './spine'
import { stretchClips } from './stretches'
import { upperClips } from './upper'

/**
 * Un clip por ejercicio del catálogo, con el mismo `id`. Impórtalo siempre con
 * `import()`: no debe entrar en el arranque de la app.
 */
export const exerciseClips: readonly WolfAnimationClip[] = [
  ...ankleClips,
  ...hipClips,
  ...kneeClips,
  ...spineClips,
  ...shoulderClips,
  ...upperClips,
  ...dynamicClips,
  ...stretchClips,
]

export { blockClips }
