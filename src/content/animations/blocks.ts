import type { Stance } from '../../domain/mascot/depth'
import type { Side } from '../../domain/mascot/types'
import { both, clip, hold, type Pose } from './build'
import { standing } from './depth-presets'
import { NINETY } from './hips'
import { LYING, QUAD, lyingRig, opened, quadRig } from './spine'
import { ninetyStance, onSide } from './stances'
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

/** Postura mantenida en 3D: solo respira. */
const still = (stance: Stance): readonly Stance[] => [
  { ...stance, at: 0, breath: 0 },
  { ...stance, at: 0.45, breath: 1 },
]
/** Sentado sobre los talones, con los brazos largos hacia un lado. */
const SIDE_CHILD: Stance = {
  at: 0,
  pelvis: [-4, 58, -88],
  turn: [88, 0, 0],
  spine: [2, 0, -12],
  chest: [0, 0, -14],
  neck: [-6, 0, 0],
  tail: 0,
  arms: {
    L: { to: [66, 9, 42], bend: [0.5, 0.4, -0.6], end: 'palm', yaw: 28 },
    R: { to: [18, 9, 52], bend: [-0.5, 0.4, -0.6], end: 'palm', yaw: 28 },
  },
  legs: {
    L: {
      to: [18, 11, -112],
      bend: [0.3, -0.4, 1],
      end: 'flat',
      yaw: 0,
      pitch: 152,
    },
    R: {
      to: [-22, 11, -112],
      bend: [-0.3, -0.4, 1],
      end: 'flat',
      yaw: 0,
      pitch: 152,
    },
  },
  expression: 'smirk-rebel',
}
/** Rodillas a un lado, pecho al techo y brazos en cruz. */
const TWIST: Stance = {
  ...opened(0, 1, [104, 31, -26]),
  expression: 'smirk-rebel',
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
  clip('ninety-ninety-hold', {
    view: 'front',
    ms: 6000,
    on: ['hips'],
    rig: { anchor: { bone: 'pelvis', x: 214 } },
    frames: hold({ ...NINETY, ...both({ shoulder: 34, elbow: 60 }) }),
    depth: {
      kind: 'own',
      camera: { azimuth: 4, polar: 60, focus: 84, size: 330 },
      stances: still(ninetyStance({ expression: 'smirk-rebel' })),
    },
  }),
  clip('side-childs-pose', {
    view: 'side',
    ms: 6000,
    on: ['thoracic'],
    rig: quadRig,
    frames: hold({
      ...QUAD,
      pelvisRot: 62,
      ...both({ hip: 98, knee: 126, ankle: -62 }),
    }),
    depth: {
      kind: 'own',
      camera: { azimuth: 68, polar: 52, focus: 40, size: 330 },
      stances: still(SIDE_CHILD),
    },
  }),
  clip('supine-twist-hold', {
    view: 'front',
    ms: 6000,
    on: ['thoracic', 'lumbar'],
    rig: lyingRig,
    frames: hold({
      ...LYING,
      shoulderL: 120,
      upperArmLenL: 0.85,
      forearmLenL: 0.8,
      torsoTurn: 1,
      headTurn: 1,
    }),
    depth: onSide(still(TWIST)),
  }),
]
