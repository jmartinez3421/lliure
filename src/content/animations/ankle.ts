import type { SceneProp } from '../../domain/mascot/types'
import { seated, standing } from './depth-presets'
import { chairStance, inChair } from './stances'
import { FOOT, TIPTOE, both, clip, hold, keys, rep, type Pose } from './build'

const wall = (x: number): SceneProp => ({ kind: 'wall', x, facing: 'left' })

/** Rodilla hacia la pared con el talón apoyado. */
const lungeRig = (wallX: number) =>
  ({
    anchor: { bone: 'footR', x: 236 },
    flat: ['R'],
    tiptoe: ['L'],
    feet: { L: [162, TIPTOE] },
    hands: { L: [wallX - 9, 166], R: [wallX - 9, 172] },
    palms: { L: 'wall', R: 'wall' },
  }) as const

/** Pie de atrás (R) apoyado, manos en la pared. */
const calfRig = (wallX: number, front: number) =>
  ({
    anchor: { bone: 'footR', x: 128 },
    flat: ['L', 'R'],
    feet: { L: [front, FOOT] },
    hands: { L: [wallX - 9, 164], R: [wallX - 9, 170] },
    palms: { L: 'wall', R: 'wall' },
  }) as const

const chair: SceneProp = { kind: 'chair', x: 92, y: 308 }
const SEATED: Pose = {
  ...both({ hip: 88, knee: 88, shoulder: 26, elbow: 40 }),
  tailRot: -10,
}

const walkOnHeels = (front: 'L' | 'R'): Pose => {
  const back = front === 'L' ? 'R' : 'L'
  return {
    [`hip${front}`]: 20,
    [`knee${front}`]: 6,
    [`ankle${front}`]: 6,
    [`hip${back}`]: -10,
    [`knee${back}`]: 10,
    [`ankle${back}`]: 42,
    [`shoulder${front}`]: -14,
    [`shoulder${back}`]: 20,
    ...both({ elbow: 34, toe: 18 }),
  }
}

/** Pared delante: se mira de lado, para que no tape ni haya que atravesarla. */
const facingWall = { azimuth: -94, polar: 78 } as const
/** El pie recto y la rodilla en su línea: girarlo fuera es el error típico. */
const aligned = { toeOut: 0, width: { knee: 15, ankle: 15 } } as const
/** Tronco más alto: en 3D el hocico no cabe donde lo dejaba el dibujo. */
const tall = (degrees: number) => ({
  spine: [-degrees, 0, 0] as const,
  chest: [-degrees, 0, 0] as const,
  neck: [-degrees * 0.4, 0, 0] as const,
  head: [degrees * 0.6, 0, 0] as const,
})
/** Primer plano del pie derecho. */
const closeUp = { azimuth: -48, polar: 70, focus: 26, size: 150, ahead: 4 }

export const ankleClips = [
  clip('knee-to-wall', {
    view: 'side',
    ms: 3600,
    on: ['ankles'],
    rig: lungeRig(290),
    scene: [wall(290)],
    frames: rep(
      { pelvisRot: 4, hipR: 32, kneeR: 42 },
      { pelvisRot: 4, hipR: 50, kneeR: 84 },
    ),
    depth: standing({
      ...aligned,
      camera: facingWall,
      extra: () => tall(8),
    }),
  }),
  clip('ankle-knee-to-wall', {
    view: 'side',
    ms: 4200,
    on: ['ankles', 'knees'],
    rig: lungeRig(292),
    scene: [wall(292)],
    frames: rep(
      { pelvisRot: 8, hipR: 40, kneeR: 50 },
      { pelvisRot: 10, hipR: 62, kneeR: 92 },
      { hold: 0.25 },
    ),
    depth: standing({
      ...aligned,
      camera: facingWall,
      extra: () => tall(10),
    }),
  }),
  clip('ankle-dorsiflexion-rock', {
    view: 'side',
    ms: 2000,
    on: ['ankles'],
    rig: {
      anchor: { bone: 'footR', x: 226 },
      flat: ['R'],
      tiptoe: ['L'],
      feet: { L: [150, TIPTOE] },
      hands: {
        L: { bone: 'shinR', x: 2, y: -14 },
        R: { bone: 'shinR', x: 2, y: -10 },
      },
    },
    scene: [wall(290)],
    frames: rep(
      { pelvisRot: 14, hipR: 48, kneeR: 50 },
      { pelvisRot: 16, hipR: 64, kneeR: 86 },
      { hold: 0.05 },
    ),
    depth: standing({
      ...aligned,
      camera: facingWall,
      // Manos en la pared, como en sus hermanos: en la rodilla no cabía la cabeza.
      extra: () => ({
        ...tall(10),
        hands: {
          L: { to: [26, 192, 81], tilt: 180 },
          R: { to: [-26, 188, 81], tilt: 180 },
        },
      }),
    }),
  }),
  clip('soleus-stretch', {
    view: 'side',
    ms: 5000,
    on: ['ankles'],
    rig: calfRig(284, 226),
    scene: [wall(284)],
    frames: hold({ pelvisRot: 10, hipR: -8, kneeR: 22 }, {}, { kneeR: 26 }),
    depth: standing({ ...aligned, camera: facingWall }),
  }),
  clip('gastrocnemius-stretch', {
    view: 'side',
    ms: 5000,
    on: ['ankles', 'knees'],
    rig: calfRig(292, 238),
    scene: [wall(292)],
    frames: hold({ pelvisRot: 10, hipR: -23, kneeR: 0 }, {}, { hipR: -26 }),
    depth: standing({ ...aligned, camera: facingWall }),
  }),
  clip('straight-knee-calf-mobilization', {
    view: 'side',
    ms: 3000,
    on: ['ankles'],
    rig: calfRig(290, 222),
    scene: [wall(290)],
    frames: rep(
      { pelvisRot: 8, hipR: -14 },
      { pelvisRot: 10, hipR: -29 },
      { hold: 0.1 },
    ),
    depth: standing({
      ...aligned,
      camera: facingWall,
      extra: () => ({ elbows: [0.5, -1, 0] }),
    }),
  }),
  clip('bent-knee-soleus-mobilization', {
    view: 'side',
    ms: 3200,
    on: ['ankles'],
    rig: {
      anchor: { bone: 'shinL', x: 140 },
      flat: ['R'],
      feet: { R: [206, FOOT] },
      hands: {
        L: { bone: 'shinR', x: 0, y: -14 },
        R: { bone: 'shinR', x: 2, y: -10 },
      },
    },
    frames: rep(
      { hipL: 6, kneeL: 96, ankleL: -62 },
      { pelvisRot: 6, hipL: -20, kneeL: 64, ankleL: -62 },
    ),
    depth: standing({
      ...aligned,
      camera: { azimuth: -62, focus: 125, size: 320 },
    }),
  }),
  clip('ankle-dorsiflexion-isometric', {
    view: 'side',
    ms: 5000,
    on: ['ankles'],
    rig: { anchor: { bone: 'pelvis', x: 142, y: 284 } },
    scene: [
      chair,
      wall(330),
      {
        kind: 'band',
        from: { bone: 'footR', x: 14, y: 0 },
        to: [330, 344],
      },
    ],
    frames: hold(
      { ...SEATED, hipR: 80, kneeR: 58, ankleR: -6 },
      { face: 'effort' },
      { ankleR: 0 },
    ),
    depth: seated({
      camera: { azimuth: -94, focus: 120, size: 400, ahead: 20 },
    }),
  }),
  clip('ankle-eversion-isometric', {
    view: 'front',
    ms: 5000,
    on: ['ankles'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 284 },
      hands: {
        L: { bone: 'shinL', x: 0, y: -2 },
        R: { bone: 'shinR', x: 0, y: -2 },
      },
    },
    scene: [
      { kind: 'chair', x: 159, y: 308 },
      // Une los dos pies: el izquierdo la sujeta y ella tira hacia dentro.
      {
        kind: 'band',
        from: { bone: 'footR', x: -7, y: 5 },
        to: { bone: 'footL', x: 7, y: 5 },
      },
    ],
    frames: hold(
      both({ hip: 14, knee: 14, thighLen: 0.3, shinLen: 0.8 }),
      { face: 'effort' },
      { ankleR: 10 },
    ),
    depth: inChair(
      // Empuja contra la goma sin que el pie llegue a girar.
      ([0, 0.45] as const).map((at) => {
        const { legs, arms } = chairStance()
        return chairStance({
          at,
          arms,
          legs: {
            L: { ...legs.L, to: [25, 13, 56] },
            R: { ...legs.R, to: [-25, 13, 56], yaw: -9 },
          },
          breath: at ? 1 : 0,
          expression: 'effort',
        })
      }),
      { azimuth: -34, polar: 62, focus: 34, size: 200, ahead: 44 },
    ),
  }),
  clip('ankle-circle', {
    view: 'side',
    ms: 4000,
    on: ['ankles'],
    rig: { anchor: { bone: 'footL', x: 186 }, flat: ['L'] },
    camera: [222, 292, 190],
    frames: [
      [0, { hipR: 44, kneeR: 40, ankleR: 26, shoulderR: 16 }],
      [0.25, { hipR: 46, kneeR: 34, ankleR: -8, shoulderR: 16 }],
      [0.5, { hipR: 42, kneeR: 40, ankleR: -46, shoulderR: 16 }],
      [0.75, { hipR: 40, kneeR: 47, ankleR: -10, shoulderR: 16 }],
    ],
    depth: standing({
      camera: { azimuth: -38, polar: 74, focus: 62, size: 215, ahead: 24 },
      // El dibujo solo sube y baja la punta: aquí da la vuelta entera.
      extra: (at) => {
        const turn = at * Math.PI * 2
        return {
          foot: {
            R: {
              flex: -10 + 28 * Math.cos(turn),
              yaw: 28 * Math.sin(turn),
              roll: 12 * Math.sin(turn),
            },
          },
        }
      },
    }),
  }),
  clip('tibialis-raises', {
    view: 'side',
    ms: 2800,
    on: ['ankles'],
    rig: { anchor: { bone: 'footR', x: 212 } },
    scene: [{ kind: 'wall', x: 146, facing: 'right' }],
    frames: rep(
      {
        pelvisRot: -4,
        neckRot: 6,
        ...both({ hip: 16, knee: 2, ankle: -18, shoulder: 0, elbow: 8 }),
      },
      {
        pelvisRot: -4,
        neckRot: 6,
        ...both({ hip: 16, knee: 2, ankle: 12, shoulder: 0, elbow: 8 }),
      },
    ),
    depth: standing({
      ...aligned,
      camera: { azimuth: -62 },
      // La espalda toca la pared; la cabeza, más ancha en 3D, va algo delante.
      extra: () => ({
        chest: [0, 0, 0],
        neck: [20, 0, 0],
        head: [-12, 0, 0],
      }),
    }),
  }),
  clip('short-foot-hold', {
    view: 'side',
    ms: 4600,
    on: ['ankles'],
    rig: { anchor: { bone: 'footR', x: 196 }, feet: { L: [176, FOOT] } },
    camera: [206, 320, 130],
    frames: rep(
      { kneeR: 3, hipR: 3 },
      { kneeR: 6, hipR: 6, ankleR: -6, toeR: 8 },
      { hold: 0.5 },
    ),
    depth: standing({ ...aligned, camera: closeUp }),
  }),
  clip('toe-yoga', {
    view: 'side',
    ms: 3600,
    on: ['ankles'],
    rig: {
      anchor: { bone: 'footR', x: 196 },
      flat: ['R'],
      feet: { L: [170, FOOT] },
    },
    camera: [206, 320, 130],
    frames: [
      [0, { toeR: 0 }],
      [0.3, { toeR: 52 }],
      [0.5, { toeR: 52 }],
      [0.8, { toeR: -6 }],
    ],
    depth: standing({
      ...aligned,
      camera: { ...closeUp, azimuth: -22, size: 130 },
      // Primero solo el gordo; después, los demás con el gordo abajo.
      extra: keys([
        [0, { toes: { R: 0 }, bigToes: { R: 0 } }],
        [0.22, { toes: { R: 0 }, bigToes: { R: 48 } }],
        [0.42, { toes: { R: 0 }, bigToes: { R: 48 } }],
        [0.52, { toes: { R: 0 }, bigToes: { R: 0 } }],
        [0.72, { toes: { R: 40 }, bigToes: { R: 0 } }],
        [0.9, { toes: { R: 40 }, bigToes: { R: 0 } }],
      ]),
    }),
  }),
  clip('controlled-calf-raise', {
    view: 'side',
    ms: 4000,
    on: ['ankles'],
    rig: { anchor: { bone: 'toeR', x: 214 } },
    frames: [
      [0, both({ shoulder: 4, elbow: 10 }), { face: 'focused' }],
      [0.25, both({ shoulder: 4, elbow: 10, ankle: -36, toe: 36 })],
      [0.45, both({ shoulder: 4, elbow: 10, ankle: -36, toe: 36 })],
    ],
    depth: standing({ ...aligned, camera: { azimuth: -58 } }),
  }),
  clip('heel-walk', {
    view: 'side',
    ms: 1300,
    on: ['ankles'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    frames: [
      [0, walkOnHeels('R')],
      [0.5, walkOnHeels('L')],
    ],
    still: 0,
    depth: standing({ ...aligned, camera: { azimuth: -58 } }),
  }),
  clip('single-leg-balance-reach', {
    view: 'side',
    ms: 5200,
    on: ['ankles', 'knees'],
    rig: { anchor: { bone: 'footR', x: 200, y: FOOT }, flat: ['R'] },
    frames: [
      [
        0,
        {
          hipR: 10,
          kneeR: 14,
          hipL: 46,
          kneeL: 10,
          ankleL: 6,
          ...both({ shoulder: 40, elbow: 20 }),
        },
        { face: 'focused' },
      ],
      [
        0.33,
        {
          hipR: 6,
          kneeR: 8,
          hipL: 22,
          kneeL: 40,
          ...both({ shoulder: 24, elbow: 30 }),
        },
      ],
      [
        0.5,
        {
          pelvisRot: 8,
          hipR: 17,
          kneeR: 13,
          hipL: 8,
          kneeL: 52,
          ...both({ shoulder: 37, elbow: 22 }),
        },
      ],
      [
        0.66,
        {
          pelvisRot: 16,
          hipR: 28,
          kneeR: 18,
          hipL: -22,
          kneeL: 8,
          ankleL: -20,
          ...both({ shoulder: 50, elbow: 14 }),
        },
      ],
      [
        0.83,
        {
          pelvisRot: 8,
          hipR: 20,
          kneeR: 18,
          hipL: 34,
          kneeL: 62,
          ...both({ shoulder: 45, elbow: 18 }),
        },
      ],
    ],
    depth: standing({
      camera: { azimuth: -26, size: 400 },
      // Delante, al lado y atrás: la del medio sale del plano del dibujo.
      extra: keys([
        [0, { ankle: { L: 2 }, knee: { L: 2 } }],
        [0.33, { ankle: { L: 36 }, knee: { L: 24 }, foot: { L: { yaw: 14 } } }],
        [0.66, { ankle: { L: 2 }, knee: { L: 2 } }],
      ]),
    }),
  }),
  clip('single-leg-balance-y-reach', {
    view: 'side',
    ms: 6000,
    on: ['ankles', 'knees'],
    rig: { anchor: { bone: 'footR', x: 200, y: FOOT }, flat: ['R'] },
    frames: [
      [
        0,
        {
          pelvisRot: 12,
          hipR: 48,
          kneeR: 58,
          hipL: 62,
          kneeL: 8,
          ankleL: 10,
          ...both({ shoulder: 50, elbow: 20 }),
        },
        { face: 'focused' },
      ],
      [
        0.33,
        {
          hipR: 14,
          kneeR: 20,
          hipL: 26,
          kneeL: 50,
          ...both({ shoulder: 30, elbow: 40 }),
        },
      ],
      [
        0.5,
        {
          pelvisRot: 17,
          hipR: 40,
          kneeR: 37,
          hipL: 18,
          kneeL: 74,
          neckRot: -8,
          ...both({ shoulder: 50, elbow: 30 }),
        },
      ],
      [
        0.66,
        {
          pelvisRot: 34,
          hipR: 66,
          kneeR: 54,
          hipL: -14,
          kneeL: 24,
          ankleL: -20,
          neckRot: -20,
          ...both({ shoulder: 70, elbow: 20 }),
        },
      ],
      [
        0.83,
        {
          pelvisRot: 20,
          hipR: 48,
          kneeR: 46,
          hipL: 58,
          kneeL: 86,
          neckRot: -8,
          ...both({ shoulder: 60, elbow: 20 }),
        },
      ],
    ],
    depth: standing({
      camera: { azimuth: -26, size: 400 },
      // Delante, al lado y atrás: la del medio sale del plano del dibujo.
      extra: keys([
        [0, { ankle: { L: 2 }, knee: { L: 2 } }],
        [0.33, { ankle: { L: 40 }, knee: { L: 26 }, foot: { L: { yaw: 14 } } }],
        [0.66, { ankle: { L: 2 }, knee: { L: 2 } }],
      ]),
    }),
  }),
]
