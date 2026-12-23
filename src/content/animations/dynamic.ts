import type { Depth, Extra, Stance } from '../../domain/mascot/depth'
import { around, rotate, type Vec3 } from '../../domain/mascot/pose3d'
import { palmsTo, standing } from './depth-presets'
import { FOOT, both, clip, swapStance, type Pose } from './build'

/** Recepción: cadera y rodillas dobladas, brazos atrás. */
const LANDING: Pose = {
  pelvisRot: 34,
  neckRot: -16,
  ...both({ hip: 78, knee: 72, shoulder: -20, elbow: 24 }),
  ankleL: 28,
  ankleR: 28,
}
/** Más aire por arriba para los saltos. */
const HEADROOM = [200, 184, 432] as const
const AIR: Pose = both({
  hip: 8,
  knee: 16,
  ankle: -46,
  shoulder: 60,
  elbow: 20,
})

/** Una pierna de apoyo de frente (lado R) tras un salto lateral. */
const STICK_R: Pose = {
  hipR: 22,
  kneeR: 34,
  thighLenR: 0.84,
  hipL: 24,
  kneeL: 70,
  shoulderL: 58,
  elbowL: 20,
  shoulderR: 34,
  elbowR: 50,
}
const STICK_L: Pose = {
  hipL: 22,
  kneeL: 34,
  thighLenL: 0.84,
  hipR: 24,
  kneeR: 70,
  shoulderR: 58,
  elbowR: 20,
  shoulderL: 34,
  elbowL: 50,
}

/** Guardia, rodilla arriba y patada a la altura de `hip`. */
const GUARD: Pose = {
  hipL: 8,
  kneeL: 12,
  hipR: -16,
  kneeR: 30,
  ankleR: -10,
  shoulderL: 70,
  shoulderR: 50,
  ...both({ elbow: 110 }),
}
const CHAMBER: Pose = {
  pelvisRot: -6,
  hipL: 4,
  kneeL: 12,
  hipR: 76,
  kneeR: 94,
  shoulderL: 70,
  shoulderR: 30,
  ...both({ elbow: 110 }),
}
const kick = (hip: number, back: number): Pose => ({
  pelvisRot: back,
  hipL: 12 + back,
  kneeL: 12,
  hipR: hip,
  kneeR: 6,
  ankleR: -30,
  neckRot: 0 - back * 0.7,
  shoulderL: 70,
  shoulderR: -30,
  elbowL: 110,
  elbowR: 40,
})

/** Una postura de carrera mirando a `yaw`: el brazo contrario va delante. */
function runner(
  at: number,
  {
    pelvis,
    yaw = 0,
    lean = 8,
    front,
    legs,
    ...rest
  }: Pick<Stance, 'pelvis' | 'legs'> &
    Partial<Stance> & {
      yaw?: number
      lean?: number
      /** Brazo que va delante; sin él, los dos abiertos. */
      front?: 'L' | 'R'
    },
): Stance {
  const facing = around([0, 1, 0], yaw)
  const arm = (side: 'L' | 'R') => {
    const out = side === 'L' ? 1 : -1
    const local: Vec3 = !front
      ? [out * 64, 38, 16]
      : front === side
        ? [out * 26, 48, 54]
        : [out * 46, 22, -20]
    const [x, y, z] = rotate(local, facing)
    return {
      to: [pelvis[0] + x, pelvis[1] + y, pelvis[2] + z] as const,
      bend: rotate([out * 0.4, -0.5, -1], facing),
    }
  }
  return {
    at,
    pelvis,
    turn: [lean, yaw, 0],
    neck: [-lean * 0.6, 0, 0],
    arms: { L: arm('L'), R: arm('R') },
    legs,
    ...rest,
  }
}
/** Dos pasos, frenada con el pie de fuera, giro y salida en otra dirección. */
const PLANTED_L = {
  to: [18, 13, 0],
  bend: [0.2, 0, 1],
  end: 'flat',
  yaw: 0,
} as const
const BRAKE: Stance['legs'] = {
  L: PLANTED_L,
  R: { to: [-58, 13, 34], bend: [-0.45, 0, 1], end: 'flat', yaw: -12 },
}
const CUT: Depth = {
  kind: 'own',
  camera: { azimuth: -30, polar: 76, focus: 158, size: 400 },
  stances: [
    runner(0, {
      pelvis: [-6, 125, -44],
      front: 'L',
      legs: {
        L: {
          to: [14, 34, -96],
          bend: [0, 0, 1],
          end: 'flat',
          yaw: 0,
          pitch: 62,
        },
        R: { to: [-16, 13, -22], bend: [0, 0, 1], end: 'flat', yaw: 0 },
      },
      expression: 'focused',
    }),
    runner(0.16, {
      pelvis: [-2, 122, -16],
      front: 'R',
      legs: {
        L: PLANTED_L,
        R: {
          to: [-18, 42, -62],
          bend: [0, 0, 1],
          end: 'flat',
          yaw: 0,
          pitch: 58,
        },
      },
    }),
    runner(0.34, {
      pelvis: [-8, 96, 0],
      lean: 24,
      front: 'L',
      legs: BRAKE,
      expression: 'effort',
    }),
    runner(0.46, { pelvis: [-6, 94, 0], lean: 24, front: 'L', legs: BRAKE }),
    // Mientras gira, los brazos se abren para no cruzar el tronco.
    runner(0.54, {
      pelvis: [4, 100, 0],
      yaw: 32,
      lean: 20,
      legs: {
        L: {
          to: [26, 26, 0],
          bend: [0.7, 0.1, 0.7],
          end: 'flat',
          yaw: 34,
          pitch: 14,
        },
        R: {
          to: [-58, 14, 34],
          bend: [0, 0, 1],
          end: 'flat',
          yaw: 14,
          pitch: 8,
        },
      },
    }),
    runner(0.64, {
      pelvis: [14, 108, 0],
      yaw: 66,
      lean: 18,
      front: 'R',
      legs: {
        L: {
          to: [46, 38, 2],
          bend: [1, 0.2, 0.4],
          end: 'flat',
          yaw: 72,
          pitch: 10,
        },
        R: {
          to: [-56, 22, 34],
          bend: [0.5, 0, 0.8],
          end: 'flat',
          yaw: 50,
          pitch: 34,
        },
      },
    }),
    runner(0.8, {
      pelvis: [34, 122, 8],
      yaw: 74,
      lean: 10,
      front: 'L',
      legs: {
        L: { to: [40, 13, -4], bend: [1, 0, 0.3], end: 'flat', yaw: 74 },
        R: {
          to: [44, 58, 26],
          bend: [1, 0.3, 0.3],
          end: 'flat',
          yaw: 74,
          pitch: 30,
        },
      },
      expression: 'focused',
    }),
    // Vuelve al principio también con los brazos abiertos.
    runner(0.9, {
      pelvis: [14, 124, -18],
      yaw: 37,
      lean: 8,
      legs: {
        L: {
          to: [30, 26, -50],
          bend: [0.5, 0, 0.8],
          end: 'flat',
          yaw: 37,
          pitch: 30,
        },
        R: {
          to: [10, 36, 4],
          bend: [0.5, 0.2, 0.8],
          end: 'flat',
          yaw: 37,
          pitch: 14,
        },
      },
    }),
  ],
}

/** Recepción sobre la pierna derecha, con la izquierda recogida detrás. */
const STUCK: Stance = {
  at: 0,
  pelvis: [-44, 104, -12],
  turn: [20, 0, 0],
  neck: [-12, 0, 0],
  tail: 8,
  arms: {
    L: { to: [6, 136, 26], bend: [0.7, -0.4, -0.6] },
    R: { to: [-88, 142, 4], bend: [-0.4, -0.5, -1] },
  },
  legs: {
    L: {
      to: [-22, 40, -48],
      bend: [0.2, 0, 1],
      end: 'flat',
      yaw: 4,
      pitch: 58,
    },
    R: { to: [-52, 13, 2], bend: [-0.25, 0, 1], end: 'flat', yaw: -8 },
  },
  expression: 'effort',
}
/** En el aire, entre un lado y el otro. */
const BOUND: Stance = {
  ...STUCK,
  pelvis: [0, 138, -4],
  turn: [10, 0, 0],
  neck: [-6, 0, 0],
  arms: {
    L: { to: [62, 176, 18], bend: [0.3, -1, -0.4] },
    R: { to: [-62, 176, 18], bend: [-0.3, -1, -0.4] },
  },
  legs: {
    L: { to: [34, 36, -14], bend: [0.3, 0, 1], end: 'flat', yaw: 6, pitch: 34 },
    R: {
      to: [-34, 36, -14],
      bend: [-0.3, 0, 1],
      end: 'flat',
      yaw: -6,
      pitch: 34,
    },
  },
  expression: 'focused',
}

/** Desplazamiento lateral en guardia: dónde está la pelvis y cada pie. */
const shuffle = (
  at: number,
  [x, height]: readonly [number, number],
  feet: { L: readonly [number, number]; R: readonly [number, number] },
  expression: Stance['expression'] = 'focused',
): Stance => ({
  at,
  pelvis: [x, height, -16],
  turn: [20, 0, 0],
  neck: [-12, 0, 0],
  tail: 8,
  arms: {
    L: { on: 'chest', to: [30, 8, 46], bend: [0.8, -1, -0.4] },
    R: { on: 'chest', to: [-30, 8, 46], bend: [-0.8, -1, -0.4] },
  },
  legs: {
    L: {
      to: [feet.L[0], feet.L[1], 0],
      bend: [0.45, 0, 1],
      end: 'flat',
      yaw: 10,
    },
    R: {
      to: [feet.R[0], feet.R[1], 0],
      bend: [-0.45, 0, 1],
      end: 'flat',
      yaw: -10,
    },
  },
  expression,
})

/**
 * Un golpe: `turn` va de -1 (cargado a su derecha) a 1 (acabado a su izquierda)
 * y `size` es cuánto recorrido lleva.
 */
const swing = (
  at: number,
  turn: number,
  size: number,
  arms: (turn: number) => Pick<Stance, 'arms' | 'palms'>,
): Stance => ({
  at,
  pelvis: [3 * turn * size, 118, -8],
  turn: [14, 22 * turn * size, 0],
  spine: [0, 10 * turn * size, 0],
  chest: [0, 34 * turn * size, 0],
  // La cabeza se queda mirando a la bola.
  neck: [-6, -18 * turn * size, 0],
  head: [0, -26 * turn * size, 0],
  tail: 8,
  grip: { L: 1, R: 1 },
  legs: {
    L: { to: [30, 13, 0], bend: [0.25, 0, 1], end: 'flat', yaw: 12 },
    R: { to: [-30, 13, 0], bend: [-0.25, 0, 1], end: 'flat', yaw: -12 },
  },
  expression: turn > 0 ? 'effort' : 'focused',
  ...arms(turn * size),
})
/** Un golpe corto y otro entero en cada ciclo. */
const progression = (arms: Parameters<typeof swing>[3]) =>
  ([0.4, 1] as const).flatMap((size, half) => {
    const from = half / 2
    return [
      swing(from, 0, size, arms),
      swing(from + 0.16, -1, size, arms),
      swing(from + 0.27, 0.1, size, arms),
      swing(from + 0.37, 1, size, arms),
    ]
  })
const lerp = (from: Vec3, to: Vec3, t: number): Vec3 => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
]
/** Una mano: del costado, por delante, hasta el hombro contrario. */
const oneHand = (turn: number): Pick<Stance, 'arms'> => ({
  arms: {
    R: {
      on: 'chest',
      to:
        turn < 0
          ? lerp([-38, 4, 66], [-100, 28, 6], -turn)
          : lerp([-38, 4, 66], [26, 52, 50], turn),
      bend: [-0.5, -1, -0.3],
    },
    L: { on: 'chest', to: [40, 8, 48], bend: [0.9, -1, -0.3] },
  },
})
/** Las dos manos juntas, de un hombro al otro por abajo. */
const twoHands = (turn: number): Pick<Stance, 'arms' | 'palms'> => {
  const side = Math.sign(turn)
  const [x, y, z] = lerp([0, -18, 58], [36 * side, 34, 48], Math.abs(turn))
  return {
    palms: palmsTo([1, 0, 0], 'chest'),
    arms: {
      L: { on: 'chest', to: [x + 6, y, z], bend: [0.8, -1, -0.2] },
      R: { on: 'chest', to: [x - 6, y - 3, z], bend: [-0.8, -1, -0.2] },
    },
  }
}
const ACROSS = { azimuth: -14, polar: 76, focus: 158, size: 400 } as const

/** Para volver a empezar, los pies suben por encima del borde del cajón. */
const backOnBox = (at: number): Extra => {
  const t = (at - 0.86) / 0.14
  if (t <= 0) return {}
  const way = t * t * (3 - 2 * t)
  const [y, z] = [13 + 40 * way + 38 * Math.sin(Math.PI * way), 50 - 126 * way]
  return {
    feet: {
      L: { to: [16, y, z], bend: [0, 0, 1], tilt: 0 },
      R: { to: [-16, y, z], bend: [0, 0, 1], tilt: 0 },
    },
  }
}

export const dynamicClips = [
  clip('snap-down-to-stick', {
    view: 'side',
    ms: 2800,
    on: ['knees', 'hips'],
    rig: { anchor: { bone: 'pelvis', x: 196 } },
    camera: HEADROOM,
    frames: [
      [0, both({ shoulder: 150, elbow: 10 }), { face: 'focused' }],
      [
        0.14,
        {
          ...both({ shoulder: 164, elbow: 6, hip: 4, knee: 8, ankle: -40 }),
          lift: 20,
        },
      ],
      [0.3, LANDING, { face: 'effort' }],
      [0.72, LANDING],
    ],
    still: 0.3,
    depth: standing({ camera: { focus: 178, size: 440 } }),
  }),
  clip('pogo-hop-low', {
    view: 'side',
    ms: 700,
    on: ['ankles', 'knees'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    camera: HEADROOM,
    frames: [
      [
        0,
        { ...both({ hip: 6, knee: 12, ankle: 4, shoulder: 10, elbow: 60 }) },
        { face: 'focused' },
      ],
      [
        0.5,
        {
          ...both({ hip: 2, knee: 4, ankle: -46, shoulder: 18, elbow: 60 }),
          lift: 16,
        },
      ],
    ],
    depth: standing({ camera: { focus: 178, size: 440 }, toeOut: 4 }),
  }),
  clip('lateral-bound-stick', {
    view: 'front',
    ms: 3600,
    on: ['knees', 'ankles'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    camera: HEADROOM,
    frames: [
      [0, { ...STICK_R, shift: -56 }, { face: 'focused' }],
      [0.26, { ...STICK_R, shift: -56 }],
      [
        0.38,
        { ...both({ hip: 30, knee: 10, shoulder: 60, elbow: 20 }), lift: 26 },
      ],
      [0.5, { ...STICK_L, shift: 56 }, { face: 'effort' }],
      [0.76, { ...STICK_L, shift: 56 }],
      [
        0.88,
        { ...both({ hip: 30, knee: 10, shoulder: 60, elbow: 20 }), lift: 26 },
      ],
    ],
    still: 0.5,
    depth: {
      kind: 'own',
      camera: { ...ACROSS, focus: 168, size: 440 },
      stances: [
        STUCK,
        { ...STUCK, at: 0.26 },
        { ...BOUND, at: 0.38 },
        swapStance(STUCK, 0.5),
        swapStance(STUCK, 0.76),
        { ...BOUND, at: 0.88 },
      ],
    },
  }),
  clip('drop-landing-stick', {
    view: 'side',
    ms: 3600,
    on: ['knees', 'ankles'],
    rig: { anchor: { bone: 'pelvis', x: 150 } },
    scene: [{ kind: 'box', x: 74, y: 322, w: 104, h: 40 }],
    camera: HEADROOM,
    frames: [
      [
        0,
        { ...both({ shoulder: 20, elbow: 20 }), lift: 40, shift: -26 },
        { face: 'focused' },
      ],
      [
        0.2,
        {
          hipR: 34,
          kneeR: 16,
          ...both({ shoulder: 40, elbow: 20 }),
          lift: 40,
          shift: -10,
        },
      ],
      [0.34, { ...AIR, lift: 34, shift: 60 }],
      [0.46, { ...LANDING, shift: 88 }, { face: 'effort' }],
      [0.86, { ...LANDING, shift: 88 }],
    ],
    still: 0.46,
    depth: standing({
      camera: { azimuth: -58, focus: 178, size: 470, ahead: 14 },
      toeOut: 0,
      extra: backOnBox,
    }),
  }),
  clip('change-of-direction-brake-step', {
    view: 'side',
    ms: 2800,
    on: ['knees', 'ankles'],
    rig: { anchor: { bone: 'pelvis', x: 196 } },
    frames: [
      [
        0,
        {
          hipR: 46,
          kneeR: 70,
          hipL: -20,
          kneeL: 20,
          shoulderL: 50,
          shoulderR: -30,
          ...both({ elbow: 80 }),
          shift: -40,
        },
        { face: 'focused' },
      ],
      [
        0.22,
        {
          hipL: 46,
          kneeL: 70,
          hipR: -20,
          kneeR: 20,
          shoulderR: 50,
          shoulderL: -30,
          ...both({ elbow: 80 }),
          shift: -10,
        },
      ],
      [
        0.45,
        {
          pelvisRot: -4,
          hipR: 50,
          kneeR: 30,
          ankleR: 14,
          hipL: 10,
          kneeL: 82,
          ankleL: 8,
          shoulderL: 40,
          shoulderR: 10,
          ...both({ elbow: 60 }),
          shift: 26,
        },
        { face: 'effort' },
      ],
      [
        0.68,
        {
          pelvisRot: -4,
          hipR: 50,
          kneeR: 30,
          ankleR: 14,
          hipL: 10,
          kneeL: 82,
          ankleL: 8,
          shoulderL: 40,
          shoulderR: 10,
          ...both({ elbow: 60 }),
          shift: 26,
        },
      ],
    ],
    still: 0.45,
    depth: CUT,
  }),
  clip('lateral-shuffle-brake', {
    view: 'front',
    ms: 3000,
    on: ['knees', 'ankles'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    frames: [
      [
        0,
        {
          ...both({
            hip: 22,
            knee: 26,
            thighLen: 0.84,
            shoulder: 30,
            elbow: 70,
          }),
          shift: 44,
        },
        { face: 'focused' },
      ],
      [
        0.16,
        {
          ...both({
            hip: 6,
            knee: 10,
            thighLen: 0.86,
            shoulder: 30,
            elbow: 70,
          }),
          shift: 14,
          lift: 5,
        },
      ],
      [
        0.32,
        {
          ...both({
            hip: 24,
            knee: 26,
            thighLen: 0.84,
            shoulder: 30,
            elbow: 70,
          }),
          shift: -18,
        },
      ],
      [
        0.48,
        {
          hipR: 42,
          kneeR: 22,
          thighLenR: 0.84,
          hipL: 12,
          kneeL: 30,
          thighLenL: 0.66,
          ...both({ shoulder: 34, elbow: 60 }),
          shift: -34,
        },
        { face: 'effort' },
      ],
      [
        0.75,
        {
          hipR: 42,
          kneeR: 22,
          thighLenR: 0.84,
          hipL: 12,
          kneeL: 30,
          thighLenL: 0.66,
          ...both({ shoulder: 34, elbow: 60 }),
          shift: -34,
        },
      ],
    ],
    still: 0.48,
    depth: {
      kind: 'own',
      camera: ACROSS,
      stances: [
        shuffle(0, [34, 110], { L: [62, 13], R: [6, 13] }),
        shuffle(0.09, [24, 112], { L: [62, 13], R: [-16, 24] }),
        shuffle(0.18, [10, 110], { L: [40, 22], R: [-34, 13] }),
        shuffle(0.26, [-6, 110], { L: [16, 13], R: [-34, 13] }),
        shuffle(0.36, [-20, 108], { L: [16, 13], R: [-60, 22] }),
        shuffle(0.46, [-32, 94], { L: [16, 13], R: [-84, 13] }, 'effort'),
        shuffle(0.68, [-32, 94], { L: [16, 13], R: [-84, 13] }, 'effort'),
        shuffle(0.72, [-29, 98], { L: [16, 13], R: [-84, 23] }),
        shuffle(0.78, [-14, 109], { L: [16, 13], R: [-62, 25] }),
        shuffle(0.85, [0, 111], { L: [36, 22], R: [-47, 13] }),
        shuffle(0.9, [14, 112], { L: [62, 13], R: [-28, 24] }),
      ],
    },
  }),
  clip('shadow-swing-progression', {
    view: 'front',
    ms: 2400,
    on: ['shoulders', 'thoracic'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    frames: [
      [
        0,
        {
          ...both({ hip: 16, knee: 18, thighLen: 0.9 }),
          torsoTurn: -1,
          headTurn: 0.2,
          shoulderR: 96,
          elbowR: -40,
          gripR: 1,
          shoulderL: 50,
          elbowL: 30,
        },
        { face: 'focused' },
      ],
      [
        0.4,
        {
          ...both({ hip: 16, knee: 18, thighLen: 0.9 }),
          torsoTurn: 0.2,
          shoulderR: 40,
          upperArmLenR: 0.4,
          forearmLenR: 0.5,
          gripR: 1,
          shoulderL: 30,
          elbowL: 60,
        },
        { face: 'effort' },
      ],
      [
        0.62,
        {
          ...both({ hip: 16, knee: 18, thighLen: 0.9 }),
          torsoTurn: 1,
          headTurn: 0.4,
          shoulderR: -70,
          elbowR: 60,
          gripR: 1,
          shoulderL: 26,
          elbowL: 90,
        },
      ],
    ],
    still: 0,
    depth: { kind: 'own', camera: ACROSS, stances: progression(oneHand) },
  }),
  clip('practice-swing-progression', {
    view: 'front',
    ms: 3200,
    on: ['thoracic', 'hips', 'shoulders'],
    rig: { anchor: { bone: 'pelvis', x: 200 } },
    frames: [
      [
        0,
        {
          ...both({ hip: 14, knee: 16, thighLen: 0.9, grip: 1 }),
          torsoTurn: -1,
          chestRot: -4,
          headTurn: -0.2,
          shoulderR: 88,
          elbowR: -58,
        },
        { hands: { L: [138, 152] }, face: 'focused' },
      ],
      [
        0.45,
        { ...both({ hip: 14, knee: 16, thighLen: 0.9, grip: 1 }) },
        { hands: { L: [204, 246], R: [198, 246] } },
      ],
      [
        0.75,
        {
          ...both({ hip: 14, knee: 16, thighLen: 0.9, grip: 1 }),
          torsoTurn: 1,
          chestRot: 4,
          headTurn: 0.6,
          shoulderL: 88,
          elbowL: -58,
        },
        { hands: { R: [262, 152] } },
      ],
    ],
    still: 0,
    depth: { kind: 'own', camera: ACROSS, stances: progression(twoHands) },
  }),
  clip('shadow-kick-progression', {
    view: 'side',
    ms: 5200,
    on: ['hips', 'ankles'],
    rig: { anchor: { bone: 'footL', x: 184, y: FOOT }, flat: ['L'] },
    // Primero baja y luego algo más alta: es una progresión.
    frames: [
      [0, GUARD, { face: 'focused' }],
      [0.14, CHAMBER],
      [0.22, kick(48, -10), { face: 'effort' }],
      [0.31, CHAMBER, { face: 'focused' }],
      [0.46, GUARD],
      [0.62, CHAMBER],
      [0.71, kick(78, -20), { face: 'effort' }],
      [0.81, CHAMBER, { face: 'focused' }],
    ],
    still: 0.71,
    depth: standing({ camera: { azimuth: -62, focus: 165, size: 420 } }),
  }),
]
