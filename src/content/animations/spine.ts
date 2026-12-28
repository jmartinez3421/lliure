import type { Extra } from '../../domain/mascot/depth'
import type { Vec3 } from '../../domain/mascot/pose3d'
import {
  BELLY_HANDS,
  facing,
  lowered,
  lying,
  onAllFours,
  palmsTo,
  seated,
  standing,
  plateau,
} from './depth-presets'
import {
  chairStance,
  halfKneelingStance,
  inChair,
  onSide,
  sideLyingStance,
} from './stances'
import {
  FOOT,
  HAND,
  both,
  clip,
  hold,
  keys,
  rep,
  swap,
  type Frame,
  type Pose,
} from './build'

/** A cuatro patas: rodillas y manos fijas. */
export const QUAD: Pose = {
  pelvisRot: 70,
  neckRot: -32,
  headRot: -10,
  tailRot: 0,
  ...both({ hip: 70, knee: 90, ankle: -62 }),
}
export const quadRig = {
  anchor: { bone: 'shinR', x: 138 },
  hands: { L: [246, HAND], R: [240, HAND] },
  palms: { L: 'floor', R: 'floor' },
} as const
const quadNear = {
  anchor: { bone: 'shinR', x: 138 },
  hands: { L: [246, HAND] },
  palms: { L: 'floor' },
} as const

const NAPE = {
  L: { bone: 'head', x: -26, y: -24 },
  R: { bone: 'head', x: -26, y: -20 },
} as const

/** Tumbado de lado mirando de frente; L es el lado de arriba. */
export const LYING: Pose = {
  pelvisRot: -90,
  neckRot: 8,
  thighLenL: 0.45,
  thighLenR: 0.45,
  hipL: 0,
  hipR: -4,
  kneeL: 0,
  kneeR: 0,
  shinLenL: 0.8,
  shinLenR: 0.8,
  shoulderR: 166,
  upperArmLenR: 0.9,
  forearmLenR: 0.7,
}
const TOGETHER: Pose = {
  ...LYING,
  shoulderL: -30,
  upperArmLenL: 0.4,
  forearmLenL: 0.6,
  elbowL: -30,
}
const openArm = (peak: number): Frame[] => [
  [0, TOGETHER, { face: 'focused' }],
  [0.25, { ...LYING, shoulderL: 74, torsoTurn: 0.3, headTurn: 0.3 }],
  [
    0.5,
    {
      ...LYING,
      shoulderL: peak,
      upperArmLenL: 0.85,
      forearmLenL: 0.8,
      torsoTurn: 1,
      headTurn: 1,
      breath: 0.6,
    },
  ],
  [
    0.62,
    {
      ...LYING,
      shoulderL: peak,
      upperArmLenL: 0.85,
      forearmLenL: 0.8,
      torsoTurn: 1,
      headTurn: 1,
    },
  ],
]
export const lyingRig = { anchor: { bone: 'pelvis', x: 218 } } as const

const CAT_COW: Frame[] = [
  [
    0,
    {
      ...QUAD,
      pelvisRot: 84,
      spineRot: -24,
      chestRot: -8,
      neckRot: -34,
      headRot: -20,
      ...both({ hip: 84, knee: 90, ankle: -62 }),
      tailRot: 30,
    },
    { face: 'focused' },
  ],
  [
    0.5,
    {
      ...QUAD,
      pelvisRot: 42,
      spineRot: 34,
      chestRot: 26,
      neckRot: 14,
      headRot: 10,
      ...both({ hip: 42, knee: 90, ankle: -62 }),
      tailRot: -20,
    },
  ],
]

const SUPINE: Pose = { pelvisRot: -90, neckRot: 4, headRot: 6, tailRot: -140 }

/** Boca arriba con brazos y rodillas a 90°. */
const TABLE_TOP: Pose = {
  ...SUPINE,
  ...both({ hip: 90, knee: 90, shoulder: 90, elbow: 0 }),
  breath: 1,
}
const STRETCHED: Pose = {
  ...TABLE_TOP,
  hipR: 14,
  kneeR: 6,
  shoulderL: 164,
  breath: 0,
}
/** Enhebrar la aguja: brazo por debajo, mano en el suelo y brazo al techo. */
const THREADED: Extra = {
  pelvis: [14, 0, 0],
  spine: [0, 12, 0],
  chest: [0, 26, 0],
  neck: [-26, 10, 0],
  hands: {
    R: { on: 'chest', to: [-8, 28, 61], bend: [-0.4, -1, 0], aligned: true },
  },
}
const PLANTED: Extra = {
  pelvis: [8, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
  neck: [-8, 0, 0],
  hands: {
    R: { on: 'chest', to: [-34, 40, 62], bend: [-0.4, -1, 0], aligned: true },
  },
}
const OPENED: Extra = {
  pelvis: [6, 0, 0],
  spine: [0, -16, 0],
  chest: [0, -44, 0],
  neck: [-6, -20, 0],
  hands: {
    R: { on: 'chest', to: [-104, 32, -42], bend: [-0.4, -1, 0], aligned: true },
  },
}
/** De camino, el brazo va por fuera: nunca se encoge contra el hombro. */
const SWEEPING: Extra = {
  pelvis: [9, 0, 0],
  spine: [0, -8, 0],
  chest: [0, -22, 0],
  neck: [-9, -10, 0],
  hands: {
    R: { on: 'chest', to: [-94, 36, 34], bend: [-0.4, -1, 0], aligned: true },
  },
}
/** Medio arrodillado con las manos juntas: gira el pecho, no la pelvis. */
const turnedChest = (at: number, degrees: number) =>
  halfKneelingStance({
    at,
    spine: [0, degrees * 0.22, 0],
    chest: [0, degrees * 0.78, 0],
    neck: [0, degrees * 0.12, 0],
    head: [0, degrees * 0.12, 0],
    palms: palmsTo([1, 0, 0], 'chest'),
    arms: {
      L: { on: 'chest', to: [6, 20, 40], bend: [1, -0.7, -0.1] },
      R: { on: 'chest', to: [-6, 20, 40], bend: [-1, -0.7, -0.1] },
    },
    expression: 'focused',
  })

/** Sentado, manos en la nuca: gira el pecho y crece. */
const chairTurn = (at: number, amount: number) =>
  chairStance({
    at,
    spine: [0, -10 * amount, 0],
    chest: [0, -36 * amount, 0],
    neck: [0, -6 * amount, 0],
    breath: amount,
    palms: palmsTo([0, 0, 1], 'head'),
    arms: {
      L: { on: 'head', to: [16, 28, -38], bend: [1, 0.2, 0.25] },
      R: { on: 'head', to: [-16, 28, -38], bend: [-1, 0.2, 0.25] },
    },
    expression: 'focused',
  })
/** Sentado al fondo, con la espalda en el respaldo. */
const leaning = (at: number, breath: number) => {
  const { arms, legs } = chairStance()
  const back = <T extends { readonly to: Vec3 }>(limb: T) => ({
    ...limb,
    to: [limb.to[0], limb.to[1], limb.to[2] - 16] as const,
  })
  return chairStance({
    at,
    breath,
    pelvis: [0, 78, -16],
    arms: { L: back(arms.L), R: back(arms.R) },
    legs: { L: back(legs.L), R: back(legs.R) },
    expression: 'zen-closed',
  })
}

/**
 * Tumbado de lado, el brazo de arriba se abre y el pecho mira al techo. En
 * coordenadas del pecho, +X es el lado de arriba.
 */
export const opened = (at: number, amount: number, hand: Vec3) =>
  sideLyingStance({
    at,
    spine: [0, 16 * amount, 0],
    chest: [0, 56 * amount, 0],
    neck: [0, 8 * amount, -14 + 6 * amount],
    head: [0, 12 * amount, -4],
    breath: amount,
    arms: {
      L: { on: 'chest', to: hand, bend: [0.2, -1, -0.2] },
      R: { to: [-48, 10, 66], bend: [0.6, 0, 0.3] },
    },
    expression: 'focused',
  })
const openBook = (hand: Vec3) =>
  onSide([
    opened(0, 0, [6, 31, 84]),
    opened(0.25, 0.4, [98, 31, 52]),
    opened(0.48, 1, hand),
    opened(0.6, 1, hand),
    opened(0.8, 0.4, [98, 31, 52]),
  ])

const REACH_FROM: Extra = {
  ...lowered(12),
  hands: {
    R: { on: 'chest', to: [-32, 36, 84], bend: [-1, 0, -0.4], tilt: 188 },
  },
}
const REACH_TO: Extra = {
  ...lowered(12),
  hands: {
    R: { on: 'chest', to: [-34, 117, -4], bend: [-1, 0, -0.4], tilt: 180 },
  },
}
/** Manos tras la nuca con los codos abiertos: siguen a la cabeza. */
const NAPE_HANDS: Extra = {
  palms: palmsTo([0, 0, 1], 'head'),
  hands: {
    L: { on: 'head', to: [16, 28, -38], bend: [1, 0.2, 0.25] },
    R: { on: 'head', to: [-16, 28, -38], bend: [-1, 0.2, 0.25] },
  },
}

export const spineClips = [
  clip('cat-camel', {
    view: 'side',
    ms: 5600,
    on: ['thoracic', 'lumbar'],
    rig: quadRig,
    frames: CAT_COW,
    still: 0.5,
    depth: onAllFours({
      camera: { azimuth: -68 },
      extra: (at) => lowered(7 + 7 * Math.cos(2 * Math.PI * at)),
    }),
  }),
  clip('cat-cow', {
    view: 'side',
    ms: 6000,
    on: ['thoracic', 'lumbar'],
    rig: quadRig,
    frames: CAT_COW,
    still: 0.5,
    depth: onAllFours({
      camera: { azimuth: -68 },
      extra: (at) => lowered(7 + 7 * Math.cos(2 * Math.PI * at)),
    }),
  }),
  clip('thoracic-rotation-quadruped', {
    view: 'side',
    ms: 6000,
    on: ['thoracic', 'shoulders'],
    // Con la altura fija, las rodillas no se levantan al pasar el brazo.
    rig: { ...quadNear, anchor: { ...quadNear.anchor, y: 348.5 } },
    frames: [
      [
        0,
        { ...QUAD, pelvisRot: 72, chestRot: 8, neckRot: -10 },
        { hands: { R: [196, 336] }, face: 'focused' },
      ],
      [0.25, QUAD, { hands: { R: [246, 342] } }],
      [
        0.5,
        {
          ...QUAD,
          chestRot: -10,
          neckRot: -40,
          headRot: -20,
          shoulderR: -72,
          elbowR: 6,
        },
      ],
      [
        0.62,
        {
          ...QUAD,
          chestRot: -10,
          neckRot: -40,
          headRot: -20,
          shoulderR: -76,
          elbowR: 4,
        },
      ],
      [0.82, QUAD, { hands: { R: [246, 342] } }],
    ],
    still: 0.5,
    depth: onAllFours({
      camera: { azimuth: -40, focus: 95, size: 370 },
      // El brazo pasa por debajo y luego sube: el pecho gira con él.
      extra: keys([
        [0, THREADED],
        [0.25, PLANTED],
        [0.38, SWEEPING],
        [0.5, OPENED],
        [0.62, OPENED],
        [0.72, SWEEPING],
        [0.82, PLANTED],
      ]),
    }),
  }),
  clip('quadruped-thoracic-rotation', {
    view: 'side',
    ms: 4400,
    on: ['thoracic'],
    rig: quadNear,
    frames: rep(
      { ...QUAD, shoulderR: 104, elbowR: 150, chestRot: 4 },
      {
        ...QUAD,
        chestRot: -12,
        neckRot: -36,
        headRot: -20,
        shoulderR: -52,
        elbowR: 150,
      },
    ),
    depth: onAllFours({
      camera: { azimuth: -40, focus: 90, size: 350 },
      extra: (at) => {
        const open = 18 - 38 * (1 - Math.cos(2 * Math.PI * at))
        return {
          pelvis: [12, 0, 0],
          palms: { R: { on: 'head', to: [0, 0, 1] } },
          spine: [0, open * 0.25, 0],
          chest: [0, open * 0.75, 0],
          neck: [-12, open * 0.2, 0],
          hands: {
            R: { on: 'head', to: [-18, 28, -37], bend: [-1, 0, 0.15] },
          },
        }
      },
    }),
  }),
  clip('open-book', {
    view: 'front',
    ms: 5600,
    on: ['thoracic'],
    rig: lyingRig,
    frames: openArm(128),
    still: 0.5,
    depth: openBook([112, 31, -32]),
  }),
  clip('open-book-rotation', {
    view: 'front',
    ms: 6000,
    on: ['thoracic', 'shoulders'],
    rig: lyingRig,
    frames: openArm(122),
    still: 0.5,
    depth: openBook([94, 31, -61]),
  }),
  clip('thoracic-windmill', {
    view: 'front',
    ms: 7000,
    on: ['thoracic', 'shoulders'],
    rig: lyingRig,
    frames: [
      [0, TOGETHER, { face: 'focused' }],
      [0.22, { ...LYING, shoulderL: 176, headTurn: 0.2 }],
      [0.45, { ...LYING, shoulderL: 120, torsoTurn: 1, headTurn: 1 }],
      [0.62, { ...LYING, shoulderL: 74, torsoTurn: 0.8, headTurn: 0.8 }],
      [0.8, { ...LYING, shoulderL: 20, torsoTurn: 0.2, headTurn: 0.2 }],
    ],
    still: 0.45,
    depth: onSide([
      opened(0, 0, [6, 31, 84]),
      opened(0.2, 0.15, [44, 100, 48]),
      opened(0.36, 0.7, [84, 92, -8]),
      opened(0.48, 1, [112, 31, -32]),
      opened(0.6, 1, [112, 31, -32]),
      opened(0.72, 0.7, [84, 92, -8]),
      opened(0.87, 0.15, [44, 100, 48]),
    ]),
  }),
  clip('bench-thoracic-extension', {
    view: 'side',
    ms: 5200,
    on: ['thoracic'],
    rig: {
      anchor: { bone: 'pelvis', x: 226 },
      feet: { L: [306, FOOT], R: [300, FOOT] },
      flat: ['L', 'R'],
      hands: NAPE,
    },
    scene: [{ kind: 'box', x: 84, y: 306, w: 96, h: 56 }],
    frames: rep(
      { pelvisRot: -48, chestRot: 6, neckRot: 10, tailRot: 70 },
      { pelvisRot: -50, chestRot: -30, neckRot: -6, tailRot: 70 },
      { hold: 0.3 },
    ),
    depth: seated({
      camera: { azimuth: -62, focus: 85, size: 360 },
      extra: () => NAPE_HANDS,
    }),
  }),
  clip('foam-roller-thoracic', {
    view: 'side',
    ms: 5000,
    on: ['thoracic'],
    rig: {
      anchor: { bone: 'chest', x: 168, y: 306 },
      feet: { L: [290, FOOT], R: [284, FOOT] },
      flat: ['L', 'R'],
      hands: NAPE,
    },
    scene: [{ kind: 'ball', x: 158, y: 346, r: 16 }],
    frames: [
      [
        0,
        { pelvisRot: -82, tailRot: -148, chestRot: 4, neckRot: 8, shift: -8 },
        { face: 'focused' },
      ],
      [
        0.3,
        {
          pelvisRot: -82,
          tailRot: -148,
          chestRot: -18,
          neckRot: -4,
          shift: -8,
        },
      ],
      [
        0.55,
        {
          pelvisRot: -82,
          tailRot: -148,
          chestRot: -18,
          neckRot: -4,
          shift: 14,
        },
      ],
      [
        0.8,
        { pelvisRot: -82, tailRot: -148, chestRot: 4, neckRot: 8, shift: 14 },
      ],
    ],
    depth: lying({
      camera: { azimuth: -62, focus: 55, size: 390 },
      neckLift: 14,
      // Los glúteos en el suelo: el dibujo los dejaba en el aire.
      extra: () => ({
        ...NAPE_HANDS,
        shift: [0, -20, -5],
        pelvis: [20, 0, 0],
        chest: [-16, 0, 0],
      }),
    }),
  }),
  clip('half-kneeling-thoracic-rotation', {
    view: 'front',
    ms: 4200,
    on: ['thoracic'],
    rig: {
      anchor: { bone: 'pelvis', x: 200 },
      hands: {
        L: { bone: 'chest', x: 6, y: -6 },
        R: { bone: 'chest', x: -6, y: -6 },
      },
    },
    frames: rep(
      {
        hipL: 16,
        thighLenL: 0.2,
        kneeL: 16,
        shinLenL: 0.8,
        hipR: 6,
        thighLenR: 0.8,
        shinLenR: 0.2,
      },
      {
        hipL: 16,
        thighLenL: 0.2,
        kneeL: 16,
        shinLenL: 0.8,
        hipR: 6,
        thighLenR: 0.8,
        shinLenR: 0.2,
        torsoTurn: 1,
        headTurn: 1,
      },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -24, polar: 76, focus: 130, size: 360 },
      stances: [
        turnedChest(0, 0),
        turnedChest(0.2, 46),
        turnedChest(0.3, 46),
        turnedChest(0.5, 0),
        turnedChest(0.7, -46),
        turnedChest(0.8, -46),
      ],
    },
  }),
  clip('seated-thoracic-rotation', {
    view: 'front',
    ms: 4200,
    on: ['thoracic'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 284 },
      hands: {
        L: { bone: 'head', x: 34, y: -24 },
        R: { bone: 'head', x: -34, y: -24 },
      },
      flipElbow: ['L', 'R'],
    },
    scene: [{ kind: 'chair', x: 159, y: 308 }],
    frames: rep(both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 }), {
      ...both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 }),
      torsoTurn: 1,
      headTurn: 1,
      chestRot: 3,
    }),
    depth: inChair([chairTurn(0, 0), chairTurn(0.42, 1), chairTurn(0.58, 1)]),
  }),
  clip('wall-thoracic-extension', {
    view: 'side',
    ms: 5000,
    on: ['thoracic', 'shoulders'],
    rig: { anchor: { bone: 'footR', x: 200 }, flat: ['L', 'R'] },
    scene: [
      { kind: 'wall', x: 122, facing: 'right' },
      { kind: 'ball', x: 136, y: 178, r: 13 },
    ],
    frames: rep(
      {
        pelvisRot: -4,
        ...both({ hip: 16, knee: 12, shoulder: 96, elbow: 10 }),
      },
      {
        pelvisRot: -4,
        chestRot: -14,
        neckRot: -4,
        ...both({ hip: 16, knee: 12, shoulder: 166, elbow: 10 }),
      },
      { hold: 0.35 },
    ),
    depth: standing({
      camera: { azimuth: -72, focus: 175, size: 410 },
      // La cabeza, más ancha en 3D, no puede llegar a la pared.
      extra: () => ({ neck: [26, 0, 0], head: [-4, 0, 0] }),
    }),
  }),
  clip('segmental-roll-down', {
    view: 'side',
    ms: 7600,
    on: ['thoracic', 'lumbar'],
    rig: { anchor: { bone: 'footR', x: 180 }, flat: ['L', 'R'] },
    frames: [
      [
        0,
        both({ hip: 6, knee: 8, shoulder: 0, elbow: 4 }),
        { face: 'focused' },
      ],
      [
        0.2,
        {
          chestRot: 18,
          neckRot: 36,
          headRot: 20,
          ...both({ hip: 6, knee: 8, shoulder: 18, elbow: 4 }),
        },
      ],
      [
        0.5,
        {
          pelvisRot: 40,
          spineRot: 44,
          chestRot: 40,
          neckRot: 30,
          headRot: 16,
          ...both({ hip: 48, knee: 14, shoulder: 124, elbow: 4 }),
        },
        { face: 'zen-closed' },
      ],
      [
        0.62,
        {
          pelvisRot: 44,
          spineRot: 46,
          chestRot: 42,
          neckRot: 30,
          headRot: 16,
          ...both({ hip: 52, knee: 14, shoulder: 132, elbow: 4 }),
        },
      ],
    ],
    still: 0.5,
    depth: standing({ camera: { azimuth: -66 }, toeOut: 4 }),
  }),
  clip('bird-dog-reach', {
    view: 'side',
    ms: 4600,
    on: ['lumbar', 'hips', 'shoulders'],
    rig: quadNear,
    frames: [
      [0, QUAD, { hands: { R: [240, HAND] }, face: 'focused' }],
      [
        0.38,
        {
          ...QUAD,
          hipL: -22,
          kneeL: 0,
          ankleL: -40,
          shoulderR: 172,
          elbowR: 0,
        },
      ],
      [
        0.6,
        {
          ...QUAD,
          hipL: -22,
          kneeL: 0,
          ankleL: -40,
          shoulderR: 172,
          elbowR: 0,
        },
      ],
    ],
    depth: onAllFours({
      camera: { azimuth: -62, focus: 85, size: 380 },
      width: { wrist: 30 },
      // El brazo sale alineado con la espalda, ya con el tronco en su sitio.
      extra: keys([
        [0, REACH_FROM],
        [0.38, REACH_TO],
        [0.6, REACH_TO],
      ]),
    }),
  }),
  clip('dead-bug-breathing', {
    view: 'side',
    ms: 11200,
    on: ['lumbar', 'hips'],
    rig: { anchor: { bone: 'pelvis', x: 222 } },
    // «Alterna»: un lado y luego el otro.
    frames: [
      [0, TABLE_TOP, { face: 'focused' }],
      [0.2, STRETCHED],
      [0.3, STRETCHED],
      [0.5, TABLE_TOP],
      [0.7, swap(STRETCHED)],
      [0.8, swap(STRETCHED)],
    ],
    depth: lying({
      camera: { focus: 70, size: 380 },
      width: { wrist: 32, elbow: 32 },
    }),
  }),
  clip('pallof-press-hold', {
    view: 'front',
    ms: 5000,
    on: ['lumbar', 'thoracic'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    scene: [
      {
        kind: 'band',
        from: { bone: 'pawR', x: 0, y: 4 },
        to: [14, 176],
      },
    ],
    frames: [
      [
        0,
        both({ hip: 14, knee: 14 }),
        {
          hands: {
            L: { bone: 'chest', x: 6, y: -4 },
            R: { bone: 'chest', x: -4, y: -4 },
          },
          face: 'focused',
        },
      ],
      [
        0.35,
        both({
          hip: 14,
          knee: 14,
          shoulder: -20,
          elbow: 0,
          upperArmLen: 0.35,
          forearmLen: 0.35,
        }),
      ],
      [
        0.75,
        {
          ...both({
            hip: 14,
            knee: 14,
            shoulder: -20,
            elbow: 0,
            upperArmLen: 0.35,
            forearmLen: 0.35,
          }),
          breath: 1,
        },
      ],
    ],
    depth: facing({
      camera: { azimuth: -32, focus: 170, size: 410 },
      extra: (at) => {
        const out = plateau(at)
        return {
          palms: palmsTo([1, 0, 0]),
          hands: {
            L: {
              on: 'chest',
              to: [6, 16 + 10 * out, 32 + 52 * out],
              bend: [1, -0.7, -0.1],
            },
            R: {
              on: 'chest',
              to: [-6, 16 + 10 * out, 32 + 52 * out],
              bend: [-1, -0.7, -0.1],
            },
          },
        }
      },
    }),
  }),
  clip('breathing-360', {
    view: 'front',
    ms: 8000,
    on: ['thoracic', 'lumbar'],
    rig: {
      anchor: { bone: 'pelvis', x: 200 },
      hands: {
        L: { bone: 'chest', x: 10, y: -16 },
        R: { bone: 'spine', x: -6, y: -6 },
      },
    },
    frames: hold(both({ hip: 76, knee: 152, ankle: -20 }), {
      face: 'zen-closed',
    }),
    depth: facing({
      camera: { azimuth: -20, polar: 76, focus: 105, size: 330 },
      forward: { knee: 34, ankle: 40 },
      extra: () => ({
        hands: {
          L: { on: 'chest', to: [4, 20, 27], bend: [1, -0.6, -0.2] },
          R: { on: 'spine', to: [-4, 14, 27], bend: [-1, -0.4, -0.3] },
        },
      }),
    }),
  }),
  clip('box-breathing', {
    view: 'front',
    ms: 16000,
    on: ['thoracic'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 284 },
      hands: {
        L: { bone: 'shinL', x: 6, y: -6 },
        R: { bone: 'shinR', x: -6, y: -6 },
      },
    },
    scene: [{ kind: 'chair', x: 159, y: 308 }],
    frames: [
      [
        0,
        both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 }),
        { face: 'zen-closed' },
      ],
      [
        0.25,
        {
          ...both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 }),
          breath: 1,
        },
      ],
      [
        0.5,
        {
          ...both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 }),
          breath: 1,
        },
      ],
      [0.75, both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 })],
    ],
    depth: inChair([
      leaning(0, 0),
      leaning(0.25, 1),
      leaning(0.5, 1),
      leaning(0.75, 0),
    ]),
  }),
  clip('crocodile-breathing', {
    view: 'side',
    ms: 8000,
    on: ['lumbar', 'thoracic'],
    rig: {
      anchor: { bone: 'pelvis', x: 186 },
      hands: {
        L: [318, HAND - 2],
        R: [312, HAND - 1],
      },
    },
    frames: hold(
      {
        pelvisRot: 90,
        neckRot: -40,
        headRot: -44,
        tailRot: -20,
        ...both({
          hip: 0,
          knee: 4,
          ankle: -62,
          upperArmLen: 0.4,
          forearmLen: 0.75,
        }),
      },
      { face: 'zen-closed' },
    ),
    depth: onAllFours({
      camera: { azimuth: -52, polar: 64, focus: 32, size: 370 },
      extra: () => ({
        shift: [0, 1.5, 0],
        palms: palmsTo([0, -1, 0]),
        hands: {
          L: { to: [7, 10, 104], bend: [1, 0.35, -0.2] },
          R: { to: [-7, 15, 100], bend: [-1, 0.35, -0.2] },
        },
      }),
    }),
  }),
  clip('90-90-breathing', {
    view: 'side',
    ms: 8000,
    on: ['thoracic', 'lumbar'],
    rig: {
      anchor: { bone: 'pelvis', x: 206 },
      hands: {
        L: { bone: 'spine', x: 27, y: -14 },
        R: { bone: 'spine', x: 28, y: -4 },
      },
    },
    scene: [{ kind: 'box', x: 224, y: 294, w: 84, h: 68 }],
    frames: hold(
      { ...SUPINE, ...both({ hip: 90, knee: 90 }) },
      { face: 'zen-closed' },
    ),
    depth: lying({
      camera: { focus: 65, size: 350 },
      extra: () => BELLY_HANDS,
    }),
  }),
  clip('side-lying-breathing', {
    view: 'front',
    ms: 8000,
    on: ['thoracic'],
    rig: {
      ...lyingRig,
      hands: { L: { bone: 'spine', x: 16, y: -20 } },
    },
    frames: hold(
      { ...LYING, shoulderR: 168, upperArmLenR: 1, forearmLenR: 1, elbowR: 0 },
      { face: 'zen-closed' },
    ),
    depth: onSide(
      ([0, 0.42] as const).map((at) =>
        sideLyingStance({
          at,
          breath: at ? 1 : 0,
          palms: { L: { on: 'chest', to: [-1, 0, -0.4] } },
          arms: {
            L: { on: 'chest', to: [38, 6, 16], bend: [1, -0.4, -0.6] },
            R: { on: 'chest', to: [-28, 104, 34], bend: [-0.2, -0.2, 1] },
          },
          expression: 'zen-closed',
        }),
      ),
    ),
  }),
]
