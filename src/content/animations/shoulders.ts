import type { Extra } from '../../domain/mascot/depth'
import type { Vec3 } from '../../domain/mascot/pose3d'
import type { SceneProp } from '../../domain/mascot/types'
import {
  facing,
  lowered,
  onAllFours,
  palmsTo,
  standing,
  plateau,
  swell,
} from './depth-presets'
import { onSide, sideLyingStance } from './stances'
import {
  HAND,
  both,
  clip,
  hold,
  keys,
  rep,
  type Frame,
  type Pose,
} from './build'

const WALL: SceneProp = { kind: 'wall', x: 276, facing: 'left' }
/** Pared detrás de Floki, visto de frente. */
const BACK_WALL: SceneProp = { kind: 'box', x: 50, y: 8, w: 300, h: 346 }

const STANCE: Pose = both({ hip: 8, knee: 8 })
const frontRig = { anchor: { bone: 'pelvis', x: 200 } } as const

/** Boca abajo con los brazos hacia delante. */
const PRONE: Pose = {
  pelvisRot: 90,
  neckRot: -36,
  headRot: -42,
  tailRot: -20,
  ...both({ hip: 0, knee: 2, ankle: -62 }),
}

/** Círculo completo del brazo, de frente: sube por delante y baja por fuera. */
const armCircle = (reach: number): Frame[] => [
  [
    0,
    { ...STANCE, shoulderR: 6, shoulderL: 10, elbowL: 10 },
    { face: 'focused' },
  ],
  [
    0.22,
    {
      ...STANCE,
      shoulderR: 60,
      upperArmLenR: 0.35,
      forearmLenR: 0.35,
      shoulderL: 10,
      elbowL: 10,
    },
  ],
  [
    0.48,
    { ...STANCE, shoulderR: reach, chestRot: 3, shoulderL: 10, elbowL: 10 },
  ],
  [0.74, { ...STANCE, shoulderR: 92, shoulderL: 10, elbowL: 10, gripR: 0.6 }],
]

const wallArms = (height: number, x = 266) => ({
  L: [x, height] as const,
  R: [x, height + 6] as const,
})
const slideRig = {
  anchor: { bone: 'footR', x: 196 },
  flat: ['L', 'R'],
} as const

/** Una mano en la pared; la otra se despega con el codo estirado. */
const PRESSED: Extra = {
  shift: [0, 0, 8],
  hands: { R: { on: 'chest', to: [-34, 92, 62], straight: true } },
}
const LIFTED: Extra = {
  shift: [0, 0, 8],
  hands: { R: { on: 'chest', to: [-58, 112, 8], straight: true } },
}

/** Hombro derecho y codo pegado al costado, en coordenadas del pecho. */
const SHOULDER_R = [-30, 31, 0] as const
const ELBOW_R = [-34, -15, 0] as const
/** La otra mano, en la cadera. */
const OTHER_ON_HIP = {
  on: 'pelvis',
  to: [27, 6, 4],
  bend: [1, 0.2, -0.4],
} as const

/**
 * El brazo dibuja el círculo más grande que puede: sube por delante, pasa junto
 * a la oreja y baja por fuera y atrás. `reach` es lo que mide estirado.
 */
const shoulderCircle = (reach: number) =>
  facing({
    camera: { azimuth: -12, focus: 172, size: 420 },
    extra: (at) => {
      const turn = at * 2 * Math.PI
      const [up, ahead] = [0 - Math.cos(turn), Math.sin(turn)]
      const behind = Math.max(0, 0 - ahead)
      const way = [
        -0.22 - 0.95 * behind,
        up,
        ahead > 0 ? ahead : ahead * 0.4,
      ] as const
      const size = Math.hypot(...way) / reach
      return {
        // El dibujo ladeaba el pecho; el texto pide el tronco quieto.
        chest: [0, 0, 3 * swell(at)],
        palms: {
          L: { on: 'pelvis', to: [-1, 0, 0] },
          R: { to: [1, 0, 1.6 * behind] },
        },
        hands: {
          L: OTHER_ON_HIP,
          R: {
            on: 'chest',
            to: [
              SHOULDER_R[0] + way[0] / size,
              SHOULDER_R[1] + way[1] / size,
              SHOULDER_R[2] + way[2] / size,
            ],
            bend: [0, 0 - ahead, up],
          },
        },
      }
    },
  })

/** El antebrazo de abajo baja hacia los pies; el codo no se mueve. */
const sleeper = (at: number, degrees: number, breath = 0) => {
  const angle = (degrees * Math.PI) / 180
  const hand = [
    -30 + 44 * Math.cos(angle),
    31 - 44 * Math.sin(angle),
    46,
  ] as const
  return sideLyingStance({
    at,
    breath,
    palms: { L: { on: 'chest', to: [-0.6, -1, 0] } },
    arms: {
      R: { on: 'chest', to: hand, bend: [0, 0, 1] },
      L: {
        on: 'chest',
        to: [hand[0] + 9, hand[1] + 11, 48],
        bend: [1, 0.2, 0.4],
      },
    },
    expression: 'focused',
  })
}

/** Brazos en Y, T y W, un poco despegados del suelo. */
const lifted = (
  [x, y]: readonly [number, number],
  bend: Vec3,
  palm: Vec3,
  lift = -10,
): Extra => ({
  // El dibujo subía la cabeza al extender el pecho.
  neck: [lift < 0 ? 20 : 0, 0, 0],
  palms: palmsTo(palm, 'chest'),
  hands: {
    L: { on: 'chest', to: [x, y, lift], bend },
    R: {
      on: 'chest',
      to: [0 - x, y, lift],
      bend: [0 - bend[0], bend[1], bend[2]],
    },
  },
})
const LETTER_Y = [
  [84, 96],
  [0.7, -0.7, 0],
  [1, 0, 0],
] as const
const LETTER_T = lifted([117, 31], [0, -1, 0], [0, 1, 0])
const LETTER_W: Extra = {
  ...lifted([74, 60], [0.2, -1, 0], [0.6, 1, 0]),
  neck: [24, 0, 0],
  // El dibujo levantaba el cuerpo entero para doblar los codos.
  shift: [0, -9, 0],
}
const LOWERING: Extra = {
  ...lifted(...LETTER_Y, 0),
  neck: [18, 0, 0],
  shift: [0, -15, 0],
}

const plankRig = {
  anchor: { bone: 'footR', x: 84 },
  tiptoe: ['L', 'R'],
  hands: { L: [276, HAND], R: [270, HAND] },
  palms: { L: 'floor', R: 'floor' },
} as const

export const shoulderClips = [
  clip('shoulder-car', {
    view: 'front',
    ms: 7000,
    on: ['shoulders'],
    rig: frontRig,
    frames: armCircle(156),
    still: 0.48,
    depth: shoulderCircle(80),
  }),
  clip('shoulder-cars', {
    view: 'front',
    ms: 8000,
    on: ['shoulders'],
    rig: frontRig,
    frames: armCircle(150),
    still: 0.48,
    depth: shoulderCircle(89),
  }),
  clip('wall-slide-liftoff', {
    view: 'side',
    ms: 5000,
    on: ['shoulders'],
    rig: { ...slideRig, palms: { L: 'wall', R: 'wall' } },
    scene: [WALL],
    frames: [
      [0, STANCE, { hands: wallArms(148), face: 'focused' }],
      [0.4, { ...STANCE, pelvisRot: 4 }, { hands: wallArms(78) }],
      [0.55, { ...STANCE, pelvisRot: 4 }, { hands: wallArms(76, 248) }],
      [0.68, { ...STANCE, pelvisRot: 4 }, { hands: wallArms(78) }],
    ],
    depth: standing({
      camera: { azimuth: -94, focus: 175, size: 410 },
      toeOut: 2,
      width: { elbow: 34, wrist: 30 },
    }),
  }),
  clip('serratus-wall-slide', {
    view: 'side',
    ms: 4200,
    on: ['shoulders'],
    rig: {
      ...slideRig,
      anchor: { bone: 'footR', x: 172 },
      palms: { L: 'wall', R: 'wall' },
    },
    scene: [WALL],
    frames: rep(
      { ...STANCE, pelvisRot: 8, ...both({ hip: 0, knee: 0 }) },
      { ...STANCE, pelvisRot: 10, chestRot: 6, ...both({ hip: 0, knee: 0 }) },
      {
        from: { hands: wallArms(156), face: 'focused' },
        to: { hands: wallArms(94) },
      },
    ),
    depth: standing({
      camera: { azimuth: -94, focus: 175, size: 410 },
      toeOut: 2,
      width: { elbow: 34, wrist: 30 },
      extra: (at) => ({
        shoulders: { forward: 7 * swell(at), up: 3 * swell(at) },
        spine: [-3 - 3 * swell(at), 0, 0],
        chest: [-6 * swell(at), 0, 0],
        neck: [-6 * swell(at), 0, 0],
      }),
    }),
  }),
  clip('wall-shoulder-flexion-lift-off', {
    view: 'side',
    ms: 4000,
    on: ['shoulders'],
    rig: {
      anchor: { bone: 'shinR', x: 132 },
      hands: { L: [294, 236] },
      palms: { L: 'wall' },
    },
    scene: [{ kind: 'wall', x: 304, facing: 'left' }],
    frames: rep(
      {
        pelvisRot: 48,
        neckRot: -14,
        ...both({ hip: 48, knee: 90, ankle: -62 }),
      },
      {
        pelvisRot: 48,
        neckRot: -14,
        ...both({ hip: 48, knee: 90, ankle: -62 }),
        shoulderR: 176,
        elbowR: 0,
      },
      { from: { hands: { R: [294, 242] }, face: 'focused' } },
    ),
    depth: standing({
      camera: { azimuth: -62, focus: 125, size: 370 },
      toeOut: 0,
      // El brazo que se despega se abre un poco para no perderse tras la cabeza.
      extra: keys([
        [0, PRESSED],
        [0.425, LIFTED],
        [0.575, LIFTED],
      ]),
    }),
  }),
  clip('wall-slide', {
    view: 'front',
    ms: 4600,
    on: ['shoulders', 'thoracic'],
    rig: frontRig,
    scene: [BACK_WALL],
    frames: rep(
      { ...STANCE, ...both({ shoulder: 82, elbow: -88 }) },
      { ...STANCE, ...both({ shoulder: 142, elbow: -36 }) },
    ),
    depth: facing({
      camera: { azimuth: -24, focus: 172, size: 410 },
      forward: { elbow: -33, wrist: -31 },
      extra: () => ({ shift: [0, 0, -5], palms: palmsTo([0, 0, 1]) }),
    }),
  }),
  clip('wall-angel', {
    view: 'front',
    ms: 5200,
    on: ['shoulders', 'thoracic'],
    rig: frontRig,
    scene: [BACK_WALL],
    frames: rep(
      { ...STANCE, ...both({ shoulder: 66, elbow: -106 }) },
      { ...STANCE, ...both({ shoulder: 158, elbow: -18 }), breath: 0.6 },
      { hold: 0.05 },
    ),
    depth: facing({
      camera: { azimuth: -24, focus: 172, size: 410 },
      forward: { elbow: -33, wrist: -27 },
      extra: () => ({ shift: [0, 1, -6], palms: palmsTo([0, 0, 1]) }),
    }),
  }),
  clip('band-external-rotation', {
    view: 'front',
    ms: 3400,
    on: ['shoulders'],
    rig: frontRig,
    scene: [
      { kind: 'band', from: { bone: 'pawR', x: 0, y: 4 }, to: [386, 196] },
    ],
    frames: [
      [
        0,
        {
          ...STANCE,
          shoulderR: 6,
          elbowR: 96,
          forearmLenR: 0.8,
          shoulderL: 40,
          elbowL: 100,
          gripR: 0.8,
        },
        { face: 'focused' },
      ],
      [
        0.25,
        {
          ...STANCE,
          shoulderR: 6,
          elbowR: 10,
          forearmLenR: 0.3,
          shoulderL: 40,
          elbowL: 100,
          gripR: 0.8,
        },
      ],
      [
        0.5,
        {
          ...STANCE,
          shoulderR: 6,
          elbowR: -84,
          forearmLenR: 0.8,
          shoulderL: 40,
          elbowL: 100,
          gripR: 0.8,
        },
      ],
      [
        0.6,
        {
          ...STANCE,
          shoulderR: 6,
          elbowR: -84,
          forearmLenR: 0.8,
          shoulderL: 40,
          elbowL: 100,
          gripR: 0.8,
        },
      ],
      [
        0.82,
        {
          ...STANCE,
          shoulderR: 6,
          elbowR: 10,
          forearmLenR: 0.3,
          shoulderL: 40,
          elbowL: 100,
          gripR: 0.8,
        },
      ],
    ],
    still: 0.5,
    depth: facing({
      camera: { azimuth: -14, focus: 168, size: 400 },
      extra: (at) => {
        // El antebrazo gira alrededor del codo, que no se mueve.
        const open = ((48 - 98 * plateau(at)) * Math.PI) / 180
        return {
          palms: {
            L: { on: 'pelvis', to: [-1, 0, 0] },
            R: { to: [Math.cos(open), 0, 0 - Math.sin(open)] },
          },
          hands: {
            L: OTHER_ON_HIP,
            R: {
              on: 'chest',
              to: [
                ELBOW_R[0] + 44 * Math.sin(open),
                ELBOW_R[1],
                ELBOW_R[2] + 44 * Math.cos(open),
              ],
              bend: [-4, -46, 0],
            },
          },
        }
      },
    }),
  }),
  clip('band-pull-apart', {
    view: 'front',
    ms: 3200,
    on: ['shoulders'],
    rig: frontRig,
    scene: [
      {
        kind: 'band',
        from: { bone: 'pawL', x: 0, y: 4 },
        to: { bone: 'pawR', x: 0, y: 4 },
      },
    ],
    frames: rep(
      {
        ...STANCE,
        ...both({
          shoulder: 40,
          elbow: 0,
          upperArmLen: 0.3,
          forearmLen: 0.3,
          grip: 0.8,
        }),
      },
      {
        ...STANCE,
        ...both({ shoulder: 88, elbow: 0, grip: 0.8 }),
        breath: 0.5,
      },
    ),
    depth: facing({
      camera: { azimuth: -30, focus: 172, size: 410 },
      extra: (at) => {
        const open = ((-6 + 72 * swell(at)) * Math.PI) / 180
        const [across, ahead] = [Math.sin(open) * 89, Math.cos(open) * 89]
        return {
          palms: palmsTo([0, -1, 0]),
          shoulders: { forward: 4 - 9 * swell(at), up: 0 },
          hands: {
            L: {
              on: 'chest',
              to: [30 + across, 31, ahead],
              bend: [0.3, -1, 0],
              straight: true,
            },
            R: {
              on: 'chest',
              to: [-30 - across, 31, ahead],
              bend: [-0.3, -1, 0],
              straight: true,
            },
          },
        }
      },
    }),
  }),
  clip('band-face-pull', {
    view: 'side',
    ms: 3200,
    on: ['shoulders', 'thoracic'],
    rig: { anchor: { bone: 'footR', x: 150 }, flat: ['L', 'R'] },
    scene: [
      { kind: 'wall', x: 346, facing: 'left' },
      { kind: 'band', from: { bone: 'pawL', x: 0, y: 4 }, to: [346, 116] },
      { kind: 'band', from: { bone: 'pawR', x: 0, y: 4 }, to: [346, 116] },
    ],
    frames: rep(
      { ...STANCE, ...both({ shoulder: 104, elbow: 4, grip: 0.8 }) },
      {
        ...STANCE,
        chestRot: -4,
        ...both({ shoulder: 66, elbow: 116, grip: 0.8 }),
      },
    ),
    depth: standing({
      camera: { azimuth: -62, focus: 165, size: 430 },
      extra: keys([
        [
          0,
          {
            hands: {
              L: { on: 'chest', to: [18, 42, 84], bend: [1, -0.2, 0] },
              R: { on: 'chest', to: [-18, 42, 84], bend: [-1, -0.2, 0] },
            },
          },
        ],
        ...([0.425, 0.575] as const).map(
          (at) =>
            [
              at,
              {
                hands: {
                  L: { on: 'chest', to: [54, 60, 28], bend: [1, 0.1, -0.5] },
                  R: { on: 'chest', to: [-54, 60, 28], bend: [-1, 0.1, -0.5] },
                },
              },
            ] as const,
        ),
      ]),
    }),
  }),
  clip('scapular-pull-up', {
    view: 'front',
    ms: 3200,
    on: ['shoulders'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 222 },
      hands: { L: [240, 42], R: [160, 42] },
      palms: { L: 'wall', R: 'wall' },
    },
    scene: [{ kind: 'bar', y: 30 }],
    frames: rep(
      both({ hip: 3, knee: 6, ankle: -30, grip: 0.9 }),
      {
        ...both({ hip: 5, knee: 10, ankle: -30, grip: 0.9 }),
        lift: 16,
        breath: 0.7,
      },
      { to: { face: 'effort' } },
    ),
    depth: facing({
      camera: { azimuth: -14, focus: 190, size: 420 },
      forward: { knee: 6, elbow: 0, wrist: 0 },
      // Codos rectos: lo que sube es el cuerpo, al bajar los hombros.
      extra: (at) => ({
        shift: [0, 12 - 2 * swell(at), 0],
        straight: 'up',
        palms: palmsTo([0, 0, 1]),
        hands: {
          L: { to: [66, 320, 0] },
          R: { to: [-66, 320, 0] },
        },
        feet: {
          L: { on: 'pelvis', to: [15, -116, -6] },
          R: { on: 'pelvis', to: [-15, -116, -6] },
        },
      }),
    }),
  }),
  clip('scapular-push-up', {
    view: 'side',
    ms: 3000,
    on: ['shoulders'],
    rig: plankRig,
    frames: rep(
      {
        pelvisRot: 73,
        neckRot: -14,
        chestRot: -5,
        ...both({ hip: 2, knee: 0 }),
      },
      {
        pelvisRot: 67,
        neckRot: -14,
        chestRot: 4,
        ...both({ hip: -2, knee: 0 }),
      },
      { to: { face: 'effort' } },
    ),
    depth: onAllFours({
      camera: { azimuth: -66, focus: 80, size: 390 },
      extra: (at) => ({
        ...lowered(-2 - 6 * swell(at)),
        straight: 'forward',
      }),
    }),
  }),
  clip('serratus-press-up', {
    view: 'side',
    ms: 3200,
    on: ['shoulders', 'thoracic'],
    rig: {
      anchor: { bone: 'shinR', x: 138 },
      hands: { L: [250, HAND], R: [244, HAND] },
      palms: { L: 'floor', R: 'floor' },
    },
    frames: rep(
      {
        pelvisRot: 76,
        chestRot: -10,
        neckRot: -26,
        ...both({ hip: 76, knee: 90, ankle: -62 }),
      },
      {
        pelvisRot: 60,
        chestRot: 16,
        neckRot: -20,
        ...both({ hip: 60, knee: 90, ankle: -62 }),
      },
    ),
    depth: onAllFours({
      camera: { azimuth: -68 },
      extra: (at) => {
        const lower = 11 - 6 * swell(at)
        return {
          ...lowered(lower),
          straight: 'forward',
        }
      },
    }),
  }),
  clip('prone-y-raise', {
    view: 'side',
    ms: 3600,
    on: ['shoulders', 'thoracic'],
    rig: { anchor: { bone: 'pelvis', x: 162 } },
    frames: rep(
      { ...PRONE, ...both({ shoulder: 172, elbow: 0 }) },
      {
        ...PRONE,
        chestRot: -12,
        neckRot: -26,
        ...both({ shoulder: 184, elbow: 0 }),
      },
      { hold: 0.25 },
    ),
    depth: onAllFours({
      camera: { azimuth: -24, polar: 48, focus: 40, size: 370 },
      extra: (at) => {
        const lift = 11 - 22 * swell(at)
        return {
          hands: {
            L: { on: 'chest', to: [82, 98, lift], bend: [1, 0, -0.4] },
            R: { on: 'chest', to: [-82, 98, lift], bend: [-1, 0, -0.4] },
          },
        }
      },
    }),
  }),
  clip('prone-y-t-w', {
    view: 'side',
    ms: 7200,
    on: ['shoulders', 'thoracic'],
    rig: { anchor: { bone: 'pelvis', x: 162 } },
    frames: [
      [
        0,
        { ...PRONE, ...both({ shoulder: 172, elbow: 0 }) },
        { face: 'focused' },
      ],
      [0.2, { ...PRONE, chestRot: -12, ...both({ shoulder: 184, elbow: 0 }) }],
      [
        0.5,
        {
          ...PRONE,
          chestRot: -12,
          ...both({
            shoulder: 150,
            elbow: 0,
            upperArmLen: 0.4,
            forearmLen: 0.4,
          }),
        },
      ],
      [
        0.75,
        {
          ...PRONE,
          chestRot: -14,
          ...both({ shoulder: 60, elbow: 130, upperArmLen: 0.6 }),
        },
      ],
      [
        0.88,
        {
          ...PRONE,
          chestRot: -14,
          ...both({ shoulder: 60, elbow: 130, upperArmLen: 0.6 }),
        },
      ],
    ],
    depth: onAllFours({
      camera: { azimuth: -20, polar: 44, focus: 34, size: 390 },
      extra: keys([
        [0, lifted(...LETTER_Y, 10)],
        [0.14, lifted(...LETTER_Y)],
        [0.24, lifted(...LETTER_Y)],
        [0.42, LETTER_T],
        [0.56, LETTER_T],
        [0.72, LETTER_W],
        [0.86, LETTER_W],
        [0.92, LOWERING],
        [0.96, { ...LOWERING, shift: [0, -8, 0] }],
      ]),
    }),
  }),
  clip('prone-external-rotation', {
    view: 'side',
    ms: 3600,
    on: ['shoulders'],
    rig: {
      anchor: { bone: 'pelvis', x: 156, y: 262 },
      hands: { L: [292, 276] },
    },
    scene: [{ kind: 'box', x: 30, y: 288, w: 210, h: 74 }],
    frames: rep(
      { ...PRONE, shoulderR: 78, upperArmLenR: 0.45, elbowR: 0 },
      { ...PRONE, shoulderR: 78, upperArmLenR: 0.45, elbowR: 92 },
    ),
    depth: onAllFours({
      camera: { azimuth: -58, polar: 66, focus: 84, size: 390 },
      extra: (at) => {
        const angle = (86 * plateau(at) * Math.PI) / 180
        return {
          hands: {
            L: { to: [40, 83, 28], bend: [1, 0.4, 0] },
            R: {
              on: 'chest',
              to: [-75, 31 + 44 * Math.sin(angle), 14 + 44 * Math.cos(angle)],
              bend: [-45, 0, 14],
            },
          },
        }
      },
    }),
  }),
  clip('sleeper-stretch', {
    view: 'front',
    ms: 5200,
    on: ['shoulders'],
    rig: {
      anchor: { bone: 'pelvis', x: 222 },
      hands: { L: { bone: 'pawR', x: 0, y: -4 } },
    },
    frames: [
      [
        0,
        {
          pelvisRot: -90,
          neckRot: 8,
          thighLenL: 0.5,
          thighLenR: 0.5,
          shoulderR: 50,
          upperArmLenR: 0.35,
          elbowR: 132,
        },
        { face: 'focused' },
      ],
      [
        0.4,
        {
          pelvisRot: -90,
          neckRot: 8,
          thighLenL: 0.5,
          thighLenR: 0.5,
          shoulderR: 50,
          upperArmLenR: 0.35,
          elbowR: 78,
          breath: 1,
        },
      ],
      [
        0.75,
        {
          pelvisRot: -90,
          neckRot: 8,
          thighLenL: 0.5,
          thighLenR: 0.5,
          shoulderR: 50,
          upperArmLenR: 0.35,
          elbowR: 74,
        },
      ],
    ],
    depth: onSide([sleeper(0, 28), sleeper(0.4, 58, 0.7), sleeper(0.75, 62)]),
  }),
  clip('cross-body-posterior-shoulder-stretch', {
    view: 'front',
    ms: 5000,
    on: ['shoulders'],
    rig: frontRig,
    frames: hold(
      {
        ...STANCE,
        shoulderR: -78,
        upperArmLenR: 0.8,
        elbowR: 0,
        shoulderL: 12,
        upperArmLenL: 0.7,
        elbowL: 142,
        forearmLenL: 0.85,
      },
      {},
      { shoulderR: -86 },
    ),
    depth: facing({
      camera: { azimuth: -16, focus: 172, size: 410 },
      extra: (at) => ({
        shoulders: { forward: 9, up: 0 },
        palms: {
          L: { on: 'chest', to: [0, 0, -1] },
          R: { on: 'chest', to: [0, -1, 0] },
        },
        hands: {
          R: {
            on: 'chest',
            to: [42, 29, 51 - 5 * swell(at)],
            bend: [0, -1, 0.3],
          },
          L: {
            on: 'chest',
            to: [18, 28, 56 - 5 * swell(at)],
            bend: [0.8, -1, 0.3],
          },
        },
      }),
    }),
  }),
]
