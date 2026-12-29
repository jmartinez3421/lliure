import type { Side } from '../../domain/mascot/types'
import { both, clip, type Pose } from './build'
import { standing } from './depth-presets'
import { passing, stride, walkRig } from './upper'

/** El brazo contrario al pie de delante acompaña el paso. */
const swinging = (forward: Side): Pose => ({
  [`shoulder${forward}`]: 24,
  [`shoulder${forward === 'L' ? 'R' : 'L'}`]: -20,
  ...both({ elbow: 16 }),
})
const LOOSE: Pose = both({ shoulder: 2, elbow: 16 })

/** Trote en el sitio: rodilla `up` arriba y brazo contrario delante. */
const jog = (up: Side): Pose => {
  const down: Side = up === 'L' ? 'R' : 'L'
  return {
    [`hip${up}`]: 48,
    [`knee${up}`]: 78,
    [`ankle${up}`]: -8,
    [`hip${down}`]: 4,
    [`knee${down}`]: 8,
    [`shoulder${down}`]: 34,
    [`shoulder${up}`]: -26,
    ...both({ elbow: 80 }),
  }
}
const FLYING: Pose = {
  ...both({ hip: 18, knee: 36, ankle: -24, shoulder: 4, elbow: 80 }),
  lift: 8,
}

/** Movimientos de los bloques genéricos que no son ningún ejercicio. */
export const blockClips = [
  clip('easy-walk', {
    view: 'side',
    ms: 1600,
    on: [],
    rig: walkRig,
    frames: [
      [0, { ...stride('R', swinging('L')) }],
      [0.25, passing('L', LOOSE)],
      [0.5, { ...stride('L', swinging('R')) }],
      [0.75, passing('R', LOOSE)],
    ],
    still: 0,
    depth: standing({ toeOut: 4 }),
  }),
  clip('easy-jog', {
    view: 'side',
    ms: 900,
    on: [],
    rig: walkRig,
    frames: [
      [0, jog('R'), { face: 'focused' }],
      [0.25, FLYING],
      [0.5, jog('L')],
      [0.75, FLYING],
    ],
    still: 0,
    depth: standing({ toeOut: 4 }),
  }),
]
