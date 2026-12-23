import {
  FOOT,
  HAND,
  both,
  clip,
  hold,
  rep,
  type Frame,
  type Pose,
} from './build'

/** A cuatro patas: rodillas y manos fijas. */
const QUAD: Pose = {
  pelvisRot: 70,
  neckRot: -32,
  headRot: -10,
  tailRot: 0,
  ...both({ hip: 70, knee: 90, ankle: -62 }),
}
const quadRig = {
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
const LYING: Pose = {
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
const lyingRig = { anchor: { bone: 'pelvis', x: 218 } } as const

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

export const spineClips = [
  clip('cat-camel', {
    view: 'side',
    ms: 5600,
    on: ['thoracic', 'lumbar'],
    rig: quadRig,
    frames: CAT_COW,
    still: 0.5,
  }),
  clip('cat-cow', {
    view: 'side',
    ms: 6000,
    on: ['thoracic', 'lumbar'],
    rig: quadRig,
    frames: CAT_COW,
    still: 0.5,
  }),
  clip('thoracic-rotation-quadruped', {
    view: 'side',
    ms: 6000,
    on: ['thoracic', 'shoulders'],
    rig: quadNear,
    frames: [
      [
        0,
        { ...QUAD, pelvisRot: 74, chestRot: 8, neckRot: -10 },
        { hands: { R: [196, 344] }, face: 'focused' },
      ],
      [0.25, QUAD, { hands: { R: [240, HAND] } }],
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
      [0.82, QUAD, { hands: { R: [240, HAND] } }],
    ],
    still: 0.5,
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
  }),
  clip('open-book', {
    view: 'front',
    ms: 5600,
    on: ['thoracic'],
    rig: lyingRig,
    frames: openArm(128),
    still: 0.5,
  }),
  clip('open-book-rotation', {
    view: 'front',
    ms: 6000,
    on: ['thoracic', 'shoulders'],
    rig: lyingRig,
    frames: openArm(122),
    still: 0.5,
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
  }),
  clip('dead-bug-breathing', {
    view: 'side',
    ms: 5600,
    on: ['lumbar', 'hips'],
    rig: { anchor: { bone: 'pelvis', x: 222 } },
    frames: rep(
      {
        ...SUPINE,
        ...both({ hip: 90, knee: 90, shoulder: 90, elbow: 0 }),
        breath: 1,
      },
      {
        ...SUPINE,
        ...both({ hip: 90, knee: 90, shoulder: 90, elbow: 0 }),
        hipR: 14,
        kneeR: 6,
        shoulderL: 164,
      },
    ),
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
  }),
]
