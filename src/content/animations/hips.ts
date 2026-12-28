import type { Depth, Extra, Stance } from '../../domain/mascot/depth'
import type { Vec3 } from '../../domain/mascot/pose3d'
import type { SceneProp } from '../../domain/mascot/types'
import {
  HANDS_ON_HIPS,
  ON_HIPS,
  facing,
  lying,
  palmsTo,
  plateau,
  standing,
  swell,
} from './depth-presets'
import { chairStance, inChair, ninetyStance } from './stances'
import {
  FOOT,
  HAND,
  TIPTOE,
  both,
  clip,
  hold,
  rep,
  swap,
  swapStance,
  type Frame,
  type Pose,
} from './build'

/** Boca arriba, con la cabeza a la izquierda. */
const SUPINE: Pose = {
  pelvisRot: -90,
  neckRot: 4,
  headRot: 6,
  tailRot: -140,
  ...both({ shoulder: -8, elbow: 6 }),
}
const FLOOR = { anchor: { bone: 'pelvis', x: 214 } } as const

/** Puente: hombros en el suelo y cadera arriba. */
const bridge = (tilt: number, more: Pose = {}): Pose => ({
  ...SUPINE,
  pelvisRot: -90 - tilt,
  neckRot: tilt * 0.7,
  headRot: 8,
  ...both({ shoulder: -8 - tilt, elbow: 4 }),
  ...more,
})
const BRIDGE = { bone: 'chest', x: 164 } as const

/** Sentado de frente con una pierna delante (L) y la otra al lado (R). */
export const NINETY: Pose = {
  hipL: 80,
  kneeL: 164,
  thighLenL: 0.5,
  hipR: 86,
  kneeR: 6,
  shinLenR: 0.35,
  ankleR: -20,
  torsoTurn: 0.4,
  headTurn: 0.5,
}
const KNEES_UP: Pose = both({
  hip: 128,
  knee: 128,
  thighLen: 0.7,
  shinLen: 0.75,
})
const seatHands = {
  L: [256, 338],
  R: [144, 338],
} as const
const ninetyRig = {
  anchor: { bone: 'pelvis', x: 200 },
  hands: seatHands,
} as const

const NINETY_SWITCH: Frame[] = [
  [0, NINETY, { face: 'focused' }],
  [0.12, NINETY],
  [0.3, KNEES_UP],
  [0.5, swap(NINETY)],
  [0.62, swap(NINETY)],
  [0.8, KNEES_UP],
]
const DROPPED = ninetyStance()
const RISEN: Stance = {
  at: 0.31,
  pelvis: [0, 25, -14],
  turn: [-16, 0, 0],
  spine: [6, 0, 0],
  chest: [6, 0, 0],
  neck: [2, 0, 0],
  head: [2, 0, 0],
  tail: 34,
  breath: 1,
  arms: {
    L: { to: [12, 86, 22], bend: [0.6, -0.8, 0] },
    R: { to: [-12, 86, 22], bend: [-0.6, -0.8, 0] },
  },
  legs: {
    L: { to: [55, 13, 40], bend: [0, 1, 0] },
    R: { to: [-55, 13, 40], bend: [0, 1, 0] },
  },
  expression: 'smirk-rebel',
}
const NINETY_DEPTH: Depth = {
  kind: 'own',
  camera: { azimuth: 0, polar: 58, focus: 88, size: 330 },
  stances: [
    DROPPED,
    { ...DROPPED, at: 0.12 },
    RISEN,
    swapStance(DROPPED, 0.5),
    swapStance(DROPPED, 0.62),
    { ...RISEN, at: 0.81 },
  ],
}
const NINETY_LIFT = rep(
  NINETY,
  { ...NINETY, hipR: 106, kneeR: -4 },
  { to: { face: 'effort' }, hold: 0.3 },
)

/** De frente con los pies fijos: la pelvis baja (`lift`) y se desplaza. */
const wideRig = (left: number, right: number) =>
  ({
    anchor: { bone: 'pelvis', x: 200, y: 330 },
    feet: { L: [right, FOOT], R: [left, FOOT] },
    flat: ['L', 'R'],
    hands: {
      L: { bone: 'chest', x: 7, y: -6 },
      R: { bone: 'chest', x: -7, y: -6 },
    },
  }) as const

const halfKneel = {
  anchor: { bone: 'shinR', x: 142 },
  feet: { L: [212, FOOT] },
  flat: ['L'],
} as const

const bench = (x: number, w: number, y = 284): SceneProp => ({
  kind: 'box',
  x,
  y,
  w,
  h: 362 - y,
})
/** Plancha lateral sobre el codo, visto de frente. */
const SIDE_PLANK: Pose = {
  pelvisRot: -88,
  shoulderR: 88,
  elbowR: 88,
  forearmLenR: 0.4,
  shoulderL: 14,
  elbowL: 30,
  tailRot: 60,
  neckRot: 4,
}
const sidePlankRig = { anchor: { bone: 'forearmR', x: 122, y: 352 } } as const

/** Sentado, con las rodillas a `apart` del centro apretando la pelota. */
const squeezed = (at: number, apart: number) =>
  chairStance({
    at,
    legs: {
      L: {
        to: [24, 13, 56],
        bend: [(apart - 19) / 33, 1, 0.8],
        end: 'flat',
        yaw: 6,
      },
      R: {
        to: [-24, 13, 56],
        bend: [(19 - apart) / 33, 1, 0.8],
        end: 'flat',
        yaw: -6,
      },
    },
    expression: apart < 28 ? 'effort' : 'focused',
  })

/** Desde el 90/90, sube la rodilla de atrás o la de delante. */
const ninetyLift = (at: number, back: number, front: number) => {
  const { legs } = ninetyStance()
  return {
    legs: {
      L: { ...legs.L, bend: [1, -0.03 + front, 0] as const },
      R: { ...legs.R, bend: [1, 0.08 + back, 0] as const },
    },
    at,
    breath: back + front > 0 ? 1 : 0,
    expression: back + front > 0 ? ('effort' as const) : ('focused' as const),
  }
}
/** La misma, con el tronco algo atrás y las manos en el suelo. */
const ninetyPropped = (at: number, front: number) =>
  ninetyStance({
    ...ninetyLift(at, 0, front),
    turn: [-22, 62, 0],
    tail: 70,
    spine: [-6, -4, 0],
    chest: [-4, -4, 0],
    neck: [12, -8, 0],
    head: [8, -10, 0],
    arms: {
      L: { to: [-24, 9, -60], bend: [-0.6, 0, -0.8], end: 'palm', yaw: -120 },
      R: { to: [-60, 9, -4], bend: [-0.9, 0, 0.2], end: 'palm', yaw: -120 },
    },
  })

/** A cuatro patas con la pierna derecha estirada de lado. */
const rockBack = (at: number, back: number): Stance => ({
  at,
  pelvis: [8 * back, 72 - 15 * back, -58 - 37 * back],
  turn: [80 + 8 * back, 0, 0],
  neck: [-34, 0, 0],
  head: [-14, 0, 0],
  tail: 0,
  arms: {
    L: { to: [32, 9, 46], bend: [0.35, 0.2, -1], end: 'palm', yaw: 0 },
    R: { to: [-32, 9, 46], bend: [-0.35, 0.2, -1], end: 'palm', yaw: 0 },
  },
  legs: {
    L: {
      to: [16, 11, -114],
      bend: [0, -0.4, 1],
      end: 'flat',
      yaw: 0,
      pitch: 152,
    },
    R: { to: [-107, 13, -86], bend: [0, 0.3, 1], end: 'flat', yaw: -12 },
  },
  expression: 'focused',
})

/** Sentadilla de lado: cadera atrás, una rodilla dobla y la otra se estira. */
const sideSquat = (peak: number, sink: number) =>
  facing({
    camera: { azimuth: -18, focus: 128, size: 385 },
    toeOut: 24,
    forward: { knee: 44, elbow: 14, wrist: 40 },
    extra: (at) => {
      const low = Math.sin((Math.PI * at) / (peak * 2)) ** 2
      return {
        shift: [0, -sink * low, -8 - 9 * low],
        pelvis: [10 + 22 * low, 0, 0],
        neck: [-6 - 8 * low, 0, 0],
        head: [-2 - 8 * low, 0, 0],
        palms: palmsTo([1, 0, 0], 'chest'),
        hands: {
          L: { on: 'chest', to: [6, 17, 39], bend: [1, -0.8, -0.2] },
          R: { on: 'chest', to: [-6, 17, 39], bend: [-1, -0.8, -0.2] },
        },
      }
    },
  })

/**
 * Círculo de cadera: la rodilla sube por delante, se abre y vuelve por detrás.
 * `lift` y `around` son grados desde colgar y desde el frente.
 */
const hipCircle = (at: number): Extra => {
  const turn = 2 * Math.PI * at
  const lift =
    ((90 - 90 * Math.cos(turn)) * 0.5 + 6 * Math.sin(turn)) * (Math.PI / 180)
  const open = Math.min(1, Math.max(0, (at - 0.2) / 0.62))
  const around = open * open * (3 - 2 * open) * 168 * (Math.PI / 180)
  const thigh = [
    0 - Math.sin(lift) * Math.sin(around),
    0 - Math.cos(lift),
    Math.sin(lift) * Math.cos(around),
  ] as const
  // La espinilla cuelga, algo hacia atrás cuando la pierna se abre.
  const shin = [
    0.05,
    -1,
    -0.62 - 1.1 * Math.sin(lift) * Math.sin(around),
  ] as const
  const size = Math.hypot(...shin)
  const ankle = ([-14, -6, 0] as const).map(
    (n, i) => n + thigh[i]! * 58 + (shin[i]! / size) * 54,
  ) as unknown as Vec3
  return {
    // El dibujo adelantaba la pelvis al final; aquí se queda quieta.
    shift: [
      0,
      -3,
      -8 - 11 * Math.sin((Math.PI * Math.max(0, at - 0.52)) / 0.48) ** 2,
    ],
    neck: [-8, 0, 0],
    chest: [-4, 0, 0],
    feet: {
      L: { to: [17, 13, -12], bend: [0, 0, 1], tilt: 0 },
      R: { on: 'pelvis', to: ankle, bend: thigh },
    },
  }
}

/** Plancha lateral con la pierna de arriba en el banco: sube la cadera. */
const sidePlank = (foot: Vec3, sink: number) =>
  facing({
    camera: { azimuth: -14, polar: 72, focus: 62, size: 430 },
    extra: (at) => {
      const drop = 1 - plateau(at)
      return {
        shift: [0, 5 - sink * drop, 0],
        pelvis: [0, 0, -0.65 * sink * drop],
        palms: { L: ON_HIPS.L },
        // Encima del banco: en el dibujo se hundía en él.
        feet: { L: { to: foot, bend: [0, 1, 0.25] } },
        hands: {
          R: { to: [-76, 10, 44], bend: [0, -1, -0.2] },
          L: { on: 'pelvis', to: [29, 8, 8], bend: [1, 0.2, -0.4] },
        },
      }
    },
  })

/** Media sentadilla con la goma: un paso corto a un lado y vuelta. */
const bandStep = (
  at: number,
  x: number,
  feet: { L: readonly [number, number]; R: readonly [number, number] },
): Stance => ({
  at,
  pelvis: [x, 112, -14],
  turn: [16, 0, 0],
  neck: [-8, 0, 0],
  tail: 8,
  arms: {
    L: { on: 'chest', to: [10, 14, 36], bend: [1, -0.8, -0.2] },
    R: { on: 'chest', to: [-10, 14, 36], bend: [-1, -0.8, -0.2] },
  },
  legs: {
    L: {
      to: [feet.L[0], feet.L[1], 0],
      bend: [0.35, 0, 1],
      end: 'flat',
      yaw: 6,
    },
    R: {
      to: [feet.R[0], feet.R[1], 0],
      bend: [-0.35, 0, 1],
      end: 'flat',
      yaw: -6,
    },
  },
  expression: 'focused',
})

export const hipClips = [
  clip('hip-90-90-switch', {
    view: 'front',
    ms: 6400,
    on: ['hips'],
    rig: ninetyRig,
    frames: NINETY_SWITCH,
    depth: NINETY_DEPTH,
  }),
  clip('ninety-ninety-hip-switch', {
    view: 'front',
    ms: 7000,
    on: ['hips'],
    rig: ninetyRig,
    frames: NINETY_SWITCH,
    depth: NINETY_DEPTH,
  }),
  clip('hip-90-90-lift-off', {
    view: 'front',
    ms: 4200,
    on: ['hips'],
    rig: { anchor: { bone: 'pelvis', x: 214 } },
    frames: NINETY_LIFT.map(([at, pose, options]) => [
      at,
      { ...pose, ...both({ shoulder: 34, elbow: 60 }) },
      options,
    ]),
    depth: {
      kind: 'own',
      camera: { azimuth: 4, polar: 60, focus: 84, size: 330 },
      stances: [
        ninetyStance(ninetyLift(0, 0, 0)),
        ninetyStance(ninetyLift(0.35, 0.42, 0)),
        ninetyStance(ninetyLift(0.65, 0.42, 0)),
      ],
    },
  }),
  clip('ninety-ninety-hip-lift-off', {
    view: 'front',
    ms: 4600,
    on: ['hips'],
    rig: { anchor: { bone: 'pelvis', x: 214 } },
    frames: NINETY_LIFT.map(([at, pose, options]) => [
      at,
      { ...pose, ...both({ shoulder: 26, elbow: 0 }) },
      options,
    ]),
    depth: {
      kind: 'own',
      camera: { azimuth: 4, polar: 60, focus: 78, size: 340 },
      stances: [
        ninetyPropped(0, 0),
        ninetyPropped(0.35, 0.42),
        ninetyPropped(0.65, 0.42),
      ],
    },
  }),
  clip('adductor-rock-back', {
    view: 'side',
    ms: 3600,
    on: ['hips'],
    rig: {
      anchor: { bone: 'shinL', x: 138 },
      hands: { L: [262, HAND], R: [256, HAND] },
      palms: { L: 'floor', R: 'floor' },
      feet: { R: [176, FOOT] },
      flat: ['R'],
    },
    frames: rep(
      {
        pelvisRot: 68,
        neckRot: -34,
        hipL: 68,
        kneeL: 90,
        ankleL: -62,
        thighLenR: 0.62,
        shinLenR: 0.62,
      },
      {
        pelvisRot: 62,
        neckRot: -30,
        hipL: 98,
        kneeL: 126,
        ankleL: -62,
        thighLenR: 0.55,
        shinLenR: 0.62,
      },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -40, polar: 62, focus: 60, size: 380 },
      stances: [rockBack(0, 0), rockBack(0.45, 1), rockBack(0.55, 1)],
    },
  }),
  clip('cossack-squat', {
    view: 'front',
    ms: 6000,
    on: ['hips', 'ankles'],
    rig: wideRig(118, 282),
    frames: [
      [0, { lift: 64 }, { face: 'focused' }],
      [0.25, { lift: 28, shift: -34, headTurn: -0.3 }],
      [0.5, { lift: 64 }],
      [0.75, { lift: 28, shift: 34, headTurn: 0.3 }],
    ],
    depth: sideSquat(0.25, 6),
  }),
  clip('lateral-lunge-shift', {
    view: 'front',
    ms: 3800,
    on: ['hips', 'knees'],
    rig: wideRig(124, 276),
    frames: rep(
      { lift: 72 },
      { lift: 46, shift: -36, headTurn: -0.3 },
      { hold: 0.1 },
    ),
    depth: sideSquat(0.5, 10),
  }),
  clip('adductor-sumo-stretch', {
    view: 'front',
    ms: 5200,
    on: ['hips'],
    rig: {
      ...wideRig(122, 278),
      hands: {
        L: { bone: 'shinL', x: -4, y: -20 },
        R: { bone: 'shinR', x: 4, y: -20 },
      },
    },
    frames: hold({ lift: 42 }, {}, { lift: 34 }),
    depth: facing({
      camera: { focus: 125, size: 340 },
      toeOut: 28,
      forward: { knee: 46, elbow: -10, wrist: 30 },
      extra: () => ({
        shift: [0, 0, -26],
        pelvis: [34, 0, 0],
        neck: [-14, 0, 0],
        head: [-10, 0, 0],
      }),
    }),
  }),
  clip('deep-squat-pry', {
    view: 'front',
    ms: 5000,
    on: ['hips', 'ankles'],
    rig: wideRig(152, 248),
    frames: [
      [0, { lift: 14, shift: -12 }, { face: 'focused' }],
      [0.5, { lift: 14, shift: 12 }],
    ],
    depth: facing({
      camera: { focus: 105, size: 320 },
      toeOut: 26,
      forward: { knee: 46, elbow: 24, wrist: 34 },
      extra: (at) => ({
        // El peso va de un lado a otro, algo más que en el dibujo.
        shift: [-10 * Math.cos(2 * Math.PI * at), 0, -30],
        pelvis: [22, 0, 0],
        neck: [-10, 0, 0],
      }),
    }),
  }),
  clip('assisted-deep-squat-hold', {
    view: 'side',
    ms: 5600,
    on: ['hips', 'ankles'],
    rig: {
      anchor: { bone: 'pelvis', x: 158, y: 318 },
      feet: { L: [196, FOOT], R: [190, FOOT] },
      flat: ['L', 'R'],
      hands: { L: [280, 230], R: [280, 236] },
    },
    scene: [{ kind: 'box', x: 278, y: 130, w: 18, h: 232 }],
    frames: hold({ pelvisRot: 14, spineRot: 6 }),
    depth: {
      kind: 'profile',
      camera: { azimuth: -52, polar: 78, focus: 120, size: 385 },
      toeOut: 16,
      width: { knee: 34, ankle: 25, elbow: 34, wrist: 17 },
    },
  }),
  clip('couch-stretch', {
    view: 'side',
    ms: 5600,
    on: ['hips', 'knees'],
    rig: {
      anchor: { bone: 'shinR', x: 142 },
      feet: { L: [226, FOOT] },
      flat: ['L'],
      hands: {
        L: { bone: 'shinL', x: 0, y: -14 },
        R: { bone: 'shinL', x: 2, y: -10 },
      },
    },
    scene: [{ kind: 'wall', x: 112, facing: 'right' }],
    frames: [
      [0, { pelvisRot: 16, hipR: 12, kneeR: 158 }, { face: 'focused' }],
      [0.4, { pelvisRot: 0, hipR: -14, kneeR: 148, breath: 1 }],
      [0.7, { pelvisRot: 0, hipR: -16, kneeR: 146 }],
    ],
    depth: standing({ camera: { focus: 128, size: 350 }, toeOut: 2 }),
  }),
  clip('half-kneeling-hip-flexor-glute-squeeze', {
    view: 'side',
    ms: 5000,
    on: ['hips'],
    rig: {
      ...halfKneel,
      hands: {
        L: { bone: 'pelvis', x: 16, y: -16 },
        R: { bone: 'pelvis', x: 12, y: -14 },
      },
    },
    frames: rep(
      { pelvisRot: 2, hipR: 0, kneeR: 88, ankleR: -62 },
      { pelvisRot: -6, hipR: -22, kneeR: 74, ankleR: -62 },
      { hold: 0.4 },
    ),
    depth: standing({
      camera: { focus: 135, size: 350 },
      toeOut: 2,
      extra: () => HANDS_ON_HIPS,
    }),
  }),
  clip('hip-airplane', {
    view: 'side',
    ms: 5400,
    on: ['hips', 'knees'],
    rig: { anchor: { bone: 'footR', x: 196 }, flat: ['R'] },
    frames: rep(
      {
        pelvisRot: 60,
        hipR: 74,
        kneeR: 18,
        hipL: -24,
        kneeL: 4,
        ankleL: -10,
        neckRot: -26,
        shoulderL: 60,
        shoulderR: 40,
      },
      {
        pelvisRot: 52,
        hipR: 66,
        kneeR: 18,
        hipL: -38,
        kneeL: 8,
        ankleL: -10,
        neckRot: -22,
        shoulderL: 90,
        shoulderR: -58,
      },
      { hold: 0.2 },
    ),
    depth: standing({
      camera: { azimuth: -40, focus: 130, size: 370 },
      toeOut: 2,
      // La pelvis se abre y se cierra sobre la pierna de apoyo; de perfil no se veía.
      extra: (at) => {
        const open = 12 - 34 * Math.cos(2 * Math.PI * at)
        return {
          pivot: 'R',
          palms: ON_HIPS,
          pelvis: [0, open, 0],
          chest: [0, -open * 0.4, 0],
          neck: [0, -open * 0.3, 0],
          head: [0, -open * 0.3, 0],
          hands: {
            L: { on: 'pelvis', to: [27, 6, 4], bend: [1, 0.2, -0.4] },
            R: { on: 'pelvis', to: [-27, 6, 4], bend: [-1, 0.2, -0.4] },
          },
          feet: { L: { on: 'pelvis', to: [15, -88, -48], bend: [0, 0, 1] } },
        }
      },
    }),
  }),
  clip('hip-cars', {
    view: 'side',
    ms: 7000,
    on: ['hips'],
    rig: {
      anchor: { bone: 'footL', x: 196 },
      flat: ['L'],
      hands: { L: [271, 160], R: [271, 166] },
      palms: { L: 'wall', R: 'wall' },
    },
    scene: [{ kind: 'wall', x: 280, facing: 'left' }],
    frames: [
      [0, { hipR: 6, kneeR: 40 }, { face: 'focused' }],
      [0.28, { hipR: 100, kneeR: 104, thighLenR: 0.9 }],
      [0.52, { hipR: 60, kneeR: 96, thighLenR: 0.55 }],
      [0.76, { pelvisRot: 6, hipR: -24, kneeR: 76 }],
    ],
    depth: standing({
      camera: { azimuth: -140, polar: 72, focus: 150, size: 390 },
      toeOut: 2,
      extra: hipCircle,
    }),
  }),
  clip('piriformis-stretch', {
    view: 'side',
    ms: 5200,
    on: ['hips'],
    rig: {
      ...FLOOR,
      feet: { R: { bone: 'shinL', x: 2, y: -10 } },
      hands: {
        L: { bone: 'thighL', x: -14, y: 40 },
        R: { bone: 'thighL', x: -14, y: 36 },
      },
    },
    frames: hold(
      {
        ...SUPINE,
        headRot: 14,
        hipL: 96,
        kneeL: 88,
        thighLenR: 0.42,
        shinLenR: 0.7,
      },
      {},
      { hipL: 108 },
    ),
    depth: lying({
      camera: { azimuth: -56, polar: 62, focus: 52, size: 340 },
      neckLift: 0,
      // Un 4: el tobillo derecho sobre el muslo izquierdo y la rodilla fuera.
      extra: (at) => ({
        head: [-10, 0, 0],
        feet: {
          L: {
            on: 'pelvis',
            to: [17, -45 + 9 * swell(at), 70 - 3 * swell(at)],
            bend: [0, 1, 0.6],
          },
          R: {
            on: 'pelvis',
            to: [13, 22 + 5 * swell(at), 40 - swell(at)],
            bend: [-1, 0, 0],
          },
        },
        palms: palmsTo([0, 1, 0], 'pelvis'),
        hands: {
          L: { on: 'pelvis', to: [28, 2, 38], bend: [1, 0, 0] },
          R: { on: 'pelvis', to: [3, 9, 32], bend: [-1, 0, 0] },
        },
      }),
    }),
  }),
  clip('hamstring-hinge-stretch', {
    view: 'side',
    ms: 5400,
    on: ['hips'],
    rig: {
      anchor: { bone: 'footR', x: 222 },
      flat: ['L', 'R'],
      feet: { L: [184, FOOT] },
      hands: {
        L: { bone: 'shinR', x: 8, y: -20 },
        R: { bone: 'shinR', x: 8, y: -14 },
      },
    },
    frames: [
      [
        0,
        { pelvisRot: 38, hipR: 56, kneeR: 4, neckRot: -14 },
        { face: 'focused' },
      ],
      [0.4, { pelvisRot: 58, hipR: 78, kneeR: 4, neckRot: -20, breath: 1 }],
      [0.75, { pelvisRot: 60, hipR: 80, kneeR: 4, neckRot: -20 }],
    ],
    depth: standing({ camera: { focus: 145, size: 370 }, toeOut: 2 }),
  }),
  clip('dynamic-hamstring-sweep', {
    view: 'side',
    ms: 2600,
    on: ['hips'],
    rig: FLOOR,
    frames: rep(
      { ...SUPINE, hipL: 2, kneeL: 2, hipR: 8, kneeR: 2 },
      { ...SUPINE, hipL: 2, kneeL: 2, hipR: 84, kneeR: 4, ankleR: 10 },
      { hold: 0.05 },
    ),
    depth: lying({ camera: { focus: 70, size: 360 } }),
  }),
  clip('single-leg-rdl-reach', {
    view: 'side',
    ms: 4200,
    on: ['hips', 'knees'],
    rig: { anchor: { bone: 'footR', x: 200 }, flat: ['R'] },
    frames: rep(
      {
        pelvisRot: 4,
        hipR: 8,
        kneeR: 8,
        hipL: -4,
        kneeL: 14,
        ...both({ shoulder: 10, elbow: 8 }),
      },
      {
        pelvisRot: 70,
        hipR: 84,
        kneeR: 18,
        hipL: -16,
        kneeL: 4,
        neckRot: -28,
        ...both({ shoulder: 92, elbow: 0 }),
      },
    ),
    depth: standing({ toeOut: 2, camera: { azimuth: -60 } }),
  }),
  clip('split-squat-isometric', {
    view: 'side',
    ms: 5000,
    on: ['knees', 'hips'],
    rig: {
      anchor: { bone: 'pelvis', x: 184, y: 260 },
      feet: { L: [116, TIPTOE], R: [238, FOOT] },
      flat: ['R'],
      tiptoe: ['L'],
      hands: {
        L: { bone: 'pelvis', x: 18, y: -16 },
        R: { bone: 'pelvis', x: 14, y: -14 },
      },
    },
    frames: hold({ pelvisRot: 4 }, { face: 'effort' }),
    depth: standing({
      extra: () => HANDS_ON_HIPS,
      toeOut: 2,
      camera: { focus: 140, size: 360 },
    }),
  }),
  clip('glute-bridge-march', {
    view: 'side',
    ms: 4600,
    on: ['hips', 'knees'],
    rig: { anchor: BRIDGE, feet: { L: [280, FOOT] }, flat: ['L'] },
    frames: [
      [
        0,
        bridge(18, { hipR: 28, kneeR: 92 }),
        { feet: { R: [274, FOOT] }, face: 'focused' },
      ],
      [0.35, bridge(18, { hipR: 82, kneeR: 92 })],
      [0.55, bridge(18, { hipR: 82, kneeR: 92 })],
    ],
    depth: {
      kind: 'profile',
      camera: { azimuth: -58, polar: 70, focus: 50, size: 330 },
      toeOut: 4,
      neckLift: 4,
      width: { knee: 17, ankle: 17, elbow: 46, wrist: 48 },
    },
  }),
  clip('single-leg-hamstring-bridge', {
    view: 'side',
    ms: 3800,
    on: ['knees', 'hips'],
    rig: { anchor: BRIDGE, feet: { R: [280, FOOT] }, flat: ['R'] },
    frames: rep(
      bridge(4, { hipL: 50, kneeL: 10 }),
      bridge(19, { hipL: 30, kneeL: 6 }),
      { to: { face: 'effort' } },
    ),
    depth: lying(),
  }),
  clip('hamstring-walkout', {
    view: 'side',
    ms: 6000,
    on: ['knees', 'hips'],
    rig: { anchor: BRIDGE },
    frames: [
      [
        0,
        bridge(18),
        { feet: { L: [280, FOOT], R: [274, FOOT] }, face: 'focused' },
      ],
      [0.2, bridge(16), { feet: { L: [306, FOOT], R: [274, FOOT] } }],
      [
        0.4,
        bridge(13),
        { feet: { L: [306, FOOT], R: [328, FOOT] }, face: 'effort' },
      ],
      [0.55, bridge(9), { feet: { L: [348, FOOT], R: [344, FOOT] } }],
      [0.8, bridge(15), { feet: { L: [302, FOOT], R: [280, FOOT] } }],
    ],
    still: 0.4,
    depth: lying(),
  }),
  clip('copenhagen-plank-short-lever', {
    view: 'front',
    ms: 4600,
    on: ['hips'],
    rig: sidePlankRig,
    scene: [bench(252, 112, 268)],
    frames: rep(
      { ...SIDE_PLANK, hipL: 0, kneeL: 20, hipR: 20, kneeR: 0 },
      { ...SIDE_PLANK, hipL: 0, kneeL: 20, hipR: 2, kneeR: 0 },
      { to: { face: 'effort' }, hold: 0.45 },
    ),
    depth: sidePlank([120, 105, 0], 9),
  }),
  clip('copenhagen-adduction-long-lever', {
    view: 'front',
    ms: 5200,
    on: ['hips'],
    rig: sidePlankRig,
    scene: [bench(312, 72, 268)],
    frames: rep(
      { ...SIDE_PLANK, hipL: 0, hipR: 20 },
      { ...SIDE_PLANK, hipL: 0, hipR: 0 },
      { to: { face: 'effort' }, hold: 0.45 },
    ),
    depth: sidePlank([120, 104, 0], 14),
  }),
  clip('side-lying-hip-abduction', {
    view: 'front',
    ms: 3200,
    on: ['hips'],
    rig: { anchor: { bone: 'pelvis', x: 208 } },
    frames: rep(
      {
        pelvisRot: -90,
        neckRot: 6,
        shoulderR: 168,
        shoulderL: 24,
        elbowL: 60,
        hipL: 2,
        hipR: -6,
        kneeR: -20,
      },
      {
        pelvisRot: -90,
        neckRot: 6,
        shoulderR: 168,
        shoulderL: 24,
        elbowL: 60,
        hipL: 38,
        hipR: -6,
        kneeR: -20,
      },
    ),
    depth: facing({
      camera: { azimuth: -14, polar: 68, focus: 55, size: 400 },
    }),
  }),
  clip('adductor-squeeze-isometric', {
    view: 'front',
    ms: 4600,
    on: ['hips'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 284 },
      hands: {
        L: { bone: 'shinL', x: 6, y: -6 },
        R: { bone: 'shinR', x: -6, y: -6 },
      },
    },
    scene: [
      { kind: 'chair', x: 159, y: 308 },
      { kind: 'ball', x: 200, y: 316, r: 17 },
    ],
    frames: rep(
      both({ hip: 40, knee: 40, thighLen: 0.32, shinLen: 0.8 }),
      both({ hip: 26, knee: 26, thighLen: 0.32, shinLen: 0.8 }),
      { to: { face: 'effort' }, hold: 0.4 },
    ),
    depth: inChair(
      [squeezed(0, 30), squeezed(0.3, 26.5), squeezed(0.7, 26.5)],
      {
        polar: 68,
      },
    ),
  }),
  clip('lateral-band-walk', {
    view: 'front',
    ms: 2200,
    on: ['hips', 'knees'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    scene: [
      {
        kind: 'band',
        from: { bone: 'shinL', x: 0, y: 6 },
        to: { bone: 'shinR', x: 0, y: 6 },
      },
    ],
    frames: [
      [
        0,
        both({ hip: 22, knee: 26, thighLen: 0.86, shoulder: 26, elbow: 60 }),
        { face: 'focused' },
      ],
      [
        0.5,
        {
          ...both({
            hip: 22,
            knee: 22,
            thighLen: 0.86,
            shoulder: 26,
            elbow: 60,
          }),
          hipR: 40,
          kneeR: 22,
          shift: -14,
        },
      ],
    ],
    depth: {
      kind: 'own',
      camera: { azimuth: -12, polar: 78, focus: 150, size: 380 },
      stances: [
        bandStep(0, 14, { L: [40, 13], R: [-12, 13] }),
        bandStep(0.12, 6, { L: [40, 13], R: [-28, 24] }),
        bandStep(0.25, -4, { L: [40, 13], R: [-42, 13] }),
        bandStep(0.37, -10, { L: [24, 24], R: [-42, 13] }),
        bandStep(0.5, -16, { L: [10, 13], R: [-42, 13] }),
        bandStep(0.62, -10, { L: [24, 24], R: [-42, 13] }),
        bandStep(0.75, -4, { L: [40, 13], R: [-42, 13] }),
        bandStep(0.87, 6, { L: [40, 13], R: [-28, 24] }),
      ],
    },
  }),
]
