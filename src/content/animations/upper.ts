import type { Extra } from '../../domain/mascot/depth'
import type { Vec3 } from '../../domain/mascot/pose3d'
import type { SceneProp, Side } from '../../domain/mascot/types'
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
import { chairStance, headShot, headTurns, uprightStance } from './stances'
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

const STANCE: Pose = both({ hip: 8, knee: 8 })
const upright = { anchor: { bone: 'pelvis', x: 200 } } as const

/** Sentado de frente en una silla, con las manos en los muslos. */
const SEATED: Pose = both({ hip: 30, knee: 30, thighLen: 0.32, shinLen: 0.8 })
const chair: SceneProp = { kind: 'chair', x: 159, y: 308 }
const LAP = {
  L: { bone: 'shinL', x: 6, y: -6 },
  R: { bone: 'shinR', x: -6, y: -6 },
} as const
const seatedRig = {
  anchor: { bone: 'pelvis', x: 200, y: 284 },
  hands: LAP,
} as const
/** Encuadre de cabeza y hombros, sentado. */
const HEAD_SHOT = [200, 176, 230] as const

/** Antebrazo derecho apoyado en una mesa, de perfil. */
const table: SceneProp = { kind: 'box', x: 196, y: 208, w: 74, h: 154 }
const TABLE_ARM: Pose = {
  ...STANCE,
  shoulderR: 34,
  elbowR: 56,
  shoulderL: 0,
  elbowL: 10,
}
const sideRig = { anchor: { bone: 'pelvis', x: 170 } } as const
const HAND_SHOT = [262, 206, 170] as const

/** Brazo derecho estirado al frente; la otra mano lleva la muñeca. */
const wristPull = (bend: number, grip: number): Frame[] =>
  hold(
    { ...STANCE, shoulderR: 88, elbowR: 0, wristR: -bend + 14, gripR: grip },
    {},
    { wristR: -bend },
  )
const pullRig = {
  ...sideRig,
  hands: { L: { bone: 'pawR', x: 12, y: 2 } },
} as const

/** Paso de una caminata: `front` es el pie que va delante. */
export const stride = (front: Side, arms: Pose): Pose => {
  const back: Side = front === 'L' ? 'R' : 'L'
  return {
    [`hip${front}`]: 22,
    [`knee${front}`]: 4,
    [`ankle${front}`]: 8,
    [`hip${back}`]: -18,
    [`knee${back}`]: 14,
    [`ankle${back}`]: -4,
    [`toe${back}`]: 24,
    ...arms,
  }
}
export const passing = (lifted: Side, arms: Pose): Pose => ({
  [`hip${lifted}`]: 28,
  [`knee${lifted}`]: 52,
  ...arms,
})
const walk = (arms: Pose, face: 'focused' | 'effort' = 'focused'): Frame[] => [
  [0, stride('R', arms), { face }],
  [0.25, passing('L', arms)],
  [0.5, stride('L', arms)],
  [0.75, passing('R', arms)],
]
export const walkRig = { anchor: { bone: 'pelvis', x: 200 } } as const

const QUAD = (tilt: number): Pose => ({
  pelvisRot: tilt,
  neckRot: -30,
  ...both({ ankle: -62 }),
})

/**
 * El brazo se estira hacia el centro y la otra mano lleva los dedos hacia el
 * suelo: `from` y `to` son los grados que ya ha doblado la muñeca. Con `roll` a
 * 180 el brazo va con la palma hacia arriba.
 */
const pulled = (from: number, to: number, roll = 0) =>
  standing({
    camera: { azimuth: -64, polar: 76, focus: 196, size: 170, ahead: 46 },
    extra: (at) => ({
      roll: { R: roll },
      hands: {
        R: {
          on: 'chest',
          to: [-10, 32, 86],
          tilt: -90 + from + (to - from) * Math.sin(Math.PI * at) ** 2,
        },
        L: { on: 'chest', to: [2, 18, 80], bend: [1, -0.7, 0], tilt: -60 },
      },
    }),
  })
/** Primer plano de la mano derecha, a la altura de la cara. */
const handUp = standing({
  camera: { azimuth: -72, polar: 80, focus: 202, size: 130, ahead: 32 },
  width: { wrist: 34, elbow: 36 },
})

/** Isométricos de cuello: cada mano, en la cabeza o descansando. */
const ASIDE = {
  L: { on: 'head', to: [42, -96, 4], bend: [1, 0, -0.6], tilt: 0 },
  R: { on: 'head', to: [-42, -96, 4], bend: [-1, 0, -0.6], tilt: 0 },
} as const
const palmsOnHead = (to: Vec3) => ({
  ...palmsTo([1, 0, 0], 'head'),
  R: { on: 'head', to } as const,
})
const FOREHEAD: Extra = {
  palms: palmsOnHead([0, 0, -1]),
  hands: {
    L: ASIDE.L,
    R: { on: 'head', to: [-14, 46, 44], bend: [-1, -0.4, 0.5], tilt: -180 },
  },
}
const RIGHT_SIDE: Extra = {
  palms: palmsOnHead([1, 0, 0]),
  hands: {
    L: ASIDE.L,
    R: { on: 'head', to: [-52, 34, 6], bend: [-1, -0.2, 0.3], tilt: -180 },
  },
}
const NAPE: Extra = {
  palms: palmsOnHead([0, 0, 1]),
  hands: {
    L: ASIDE.L,
    R: { on: 'head', to: [-12, 30, -42], bend: [-1, 0.1, 0], tilt: -180 },
  },
}
const LEFT_SIDE: Extra = {
  palms: palmsOnHead([1, 0, 0]),
  hands: {
    R: ASIDE.R,
    L: { on: 'head', to: [52, 34, 6], bend: [1, -0.2, 0.3], tilt: -180 },
  },
}

/** De un sitio a otro sin cruzar la cabeza. */
const AROUND_FRONT: Extra = {
  palms: palmsOnHead([1, 0, -1]),
  hands: {
    L: ASIDE.L,
    R: { on: 'head', to: [-48, 40, 40], bend: [-1, -0.3, 0.4], tilt: -180 },
  },
}
const AROUND_BACK: Extra = {
  palms: palmsOnHead([1, 0, 1]),
  hands: {
    L: ASIDE.L,
    R: { on: 'head', to: [-50, 32, -36], bend: [-1, 0, 0.1], tilt: -180 },
  },
}
/** De camino, la mano rodea el hombro por fuera. */
const BETWEEN: Extra = {
  palms: palmsOnHead([1, 0, 0]),
  hands: {
    L: { on: 'head', to: [92, -10, -6], bend: [0, -1, -0.3], tilt: -90 },
    R: { on: 'head', to: [-92, -10, -6], bend: [0, -1, -0.3], tilt: -90 },
  },
}

/** Una mano agarra el asiento para que ese hombro no suba. */
const HOLDING_SEAT = {
  to: [-40, 72, -6],
  bend: [-0.5, 0, -1],
} as const
/** La oreja va hacia el hombro izquierdo; nadie tira de la cabeza. */
const earToShoulder = (at: number, degrees: number) =>
  chairStance({
    at,
    neck: [0, 0, -degrees * 0.48],
    head: [0, 0, -degrees * 0.52],
    arms: { ...chairStance().arms, R: HOLDING_SEAT },
    breath: at,
  })
/** Mira a la axila izquierda con la barbilla baja, la mano en la nuca. */
const chinToArmpit = (at: number, amount: number) =>
  chairStance({
    at,
    neck: [18 * amount, 18 * amount, 0],
    head: [22 * amount, 20 * amount, 0],
    palms: { L: { on: 'head', to: [0, 0, 1] } },
    arms: {
      L: { on: 'head', to: [16, 34, -40], bend: [1, 0.3, 0.2] },
      R: HOLDING_SEAT,
    },
    breath: at,
    expression: 'zen-closed',
  })

/** La mano izquierda bajo la pesa, y luego de vuelta a su sitio. */
const HELPING: Extra = {
  wrist: { R: -12 },
  chest: [0, -12, 0],
  palms: { L: { to: [-0.6, 1, 0] } },
  hands: { L: { to: [-4, 164, 42], bend: [1, -1, 0] } },
}
/** De camino, por fuera de la mesa. */
const AROUND_TABLE: Extra = {
  wrist: { R: -12 },
  chest: [0, -12, 0],
  palms: { L: { to: [-1, 0.4, 0] } },
  hands: { L: { to: [66, 168, 2], bend: [1, -0.6, -0.3] } },
}
const LETTING_GO: Extra = {
  wrist: { R: -12 },
  chest: [0, -12, 0],
  palms: { L: { to: [-1, 0, 0] } },
  hands: { L: { to: [55, 128, -16], bend: [1, 0, -0.6] } },
}

export const upperClips = [
  clip('wrist-car', {
    view: 'side',
    ms: 5000,
    on: ['wrists'],
    rig: sideRig,
    scene: [table],
    camera: HAND_SHOT,
    frames: [
      [0, { ...TABLE_ARM, wristR: 52, gripR: 0.8 }],
      [0.25, { ...TABLE_ARM, wristR: 0, gripR: 0.6, forearmLenR: 0.94 }],
      [0.5, { ...TABLE_ARM, wristR: -56, gripR: 0.8 }],
      [0.75, { ...TABLE_ARM, wristR: 0, gripR: 0.9 }],
    ],
    still: 0,
    depth: standing({
      camera: { azimuth: -58, polar: 66, focus: 168, size: 170, ahead: 34 },
      extra: (at) => ({
        bent: {
          R: [46 * Math.cos(2 * Math.PI * at), 34 * Math.sin(2 * Math.PI * at)],
        },
        hands: {
          R: { on: 'chest', to: [-32, -6, 70], bend: [-0.3, -1, 0] },
        },
      }),
    }),
  }),
  clip('wrist-flexor-stretch', {
    view: 'side',
    ms: 5000,
    on: ['wrists'],
    rig: pullRig,
    camera: [246, 152, 190],
    frames: wristPull(72, -0.9),
    depth: pulled(50, 72, 180),
  }),
  clip('wrist-extensor-stretch', {
    view: 'side',
    ms: 5000,
    on: ['wrists'],
    rig: pullRig,
    camera: [246, 152, 190],
    frames: wristPull(86, 0),
    depth: pulled(64, 86),
  }),
  clip('forearm-pronation-supination', {
    view: 'front',
    ms: 3600,
    on: ['wrists'],
    rig: upright,
    camera: [170, 214, 180],
    frames: rep(
      {
        ...STANCE,
        shoulderR: 8,
        elbowR: -20,
        forearmLenR: 0.45,
        wristR: 62,
        shoulderL: 12,
      },
      {
        ...STANCE,
        shoulderR: 8,
        elbowR: -20,
        forearmLenR: 0.45,
        wristR: -62,
        shoulderL: 12,
      },
    ),
    depth: facing({
      camera: { azimuth: -52, polar: 46, focus: 162, size: 150, ahead: 26 },
      extra: (at) => ({
        // Palma abajo y palma arriba, con el codo pegado al costado.
        roll: { R: 180 * plateau(at) },
        hands: {
          R: { on: 'chest', to: [-34, -15, 44], bend: [-4, -46, 0] },
        },
      }),
    }),
  }),
  clip('wrist-extension-rock', {
    view: 'side',
    ms: 3000,
    on: ['wrists'],
    rig: {
      anchor: { bone: 'shinR', x: 132 },
      hands: { L: [238, HAND], R: [232, HAND] },
      palms: { L: 'floor', R: 'floor' },
    },
    frames: rep(
      { ...QUAD(66), ...both({ hip: 78, knee: 102, ankle: -62 }) },
      { ...QUAD(72), ...both({ hip: 56, knee: 74, ankle: -62 }) },
      { hold: 0.08 },
    ),
    depth: onAllFours({
      camera: { azimuth: -60, focus: 75 },
      extra: () => lowered(12),
    }),
  }),
  clip('wrist-flexion-rock', {
    view: 'side',
    ms: 3400,
    on: ['wrists'],
    rig: {
      anchor: { bone: 'shinR', x: 132 },
      hands: { L: [216, HAND], R: [212, HAND] },
      palms: { L: 'floor-back', R: 'floor-back' },
    },
    frames: rep(
      { ...QUAD(68), ...both({ hip: 68, knee: 90, ankle: -62 }) },
      { ...QUAD(66), ...both({ hip: 74, knee: 98, ankle: -62 }) },
      { hold: 0.08 },
    ),
    depth: onAllFours({
      camera: { azimuth: -60, focus: 75 },
      extra: () => lowered(6),
    }),
  }),
  clip('finger-tendon-glides', {
    view: 'side',
    ms: 4600,
    on: ['wrists'],
    rig: sideRig,
    camera: [232, 150, 150],
    frames: [
      [0, { ...STANCE, shoulderR: 40, elbowR: 112, gripR: -1 }],
      [0.3, { ...STANCE, shoulderR: 40, elbowR: 112, gripR: 0.5 }],
      [0.55, { ...STANCE, shoulderR: 40, elbowR: 112, gripR: 1 }],
      [0.7, { ...STANCE, shoulderR: 40, elbowR: 112, gripR: 1 }],
    ],
    depth: handUp,
  }),
  clip('finger-extension-band', {
    view: 'side',
    ms: 2600,
    on: ['wrists'],
    rig: sideRig,
    scene: [
      {
        kind: 'band',
        from: { bone: 'fingersR', x: -13, y: 1 },
        to: { bone: 'fingersR', x: 13, y: 1 },
      },
    ],
    camera: [232, 150, 150],
    frames: rep(
      { ...STANCE, shoulderR: 40, elbowR: 112, gripR: 0.6 },
      { ...STANCE, shoulderR: 40, elbowR: 112, gripR: -1 },
    ),
    depth: handUp,
  }),
  clip('eccentric-wrist-extension', {
    view: 'side',
    ms: 5000,
    on: ['wrists'],
    rig: sideRig,
    scene: [table, { kind: 'dumbbell', side: 'R' }],
    camera: HAND_SHOT,
    frames: [
      [0, { ...TABLE_ARM, wristR: -44, gripR: 1 }, { face: 'focused' }],
      [0.2, { ...TABLE_ARM, wristR: 40, gripR: 1 }],
      [0.3, { ...TABLE_ARM, wristR: 40, gripR: 1 }],
    ],
    still: 0.2,
    depth: standing({
      camera: { azimuth: -62, polar: 70, focus: 160, size: 210, ahead: 48 },
      width: { wrist: 28, elbow: 32 },
      // La otra mano ayuda a subir y suelta para bajar despacio.
      extra: keys([
        [0, HELPING],
        [0.2, HELPING],
        [0.29, AROUND_TABLE],
        [0.38, LETTING_GO],
        [0.82, LETTING_GO],
        [0.91, AROUND_TABLE],
      ]),
    }),
  }),
  clip('chin-tuck', {
    view: 'side',
    ms: 4200,
    on: ['neck'],
    rig: { anchor: { bone: 'pelvis', x: 170, y: 284 } },
    scene: [{ kind: 'chair', x: 120, y: 308 }],
    camera: [196, 176, 230],
    frames: rep(
      {
        ...both({ hip: 88, knee: 88, shoulder: 26, elbow: 40 }),
        neckRot: 26,
        headRot: -24,
      },
      {
        ...both({ hip: 88, knee: 88, shoulder: 26, elbow: 40 }),
        neckRot: -12,
        headRot: 20,
      },
      { hold: 0.35 },
    ),
    depth: seated({
      camera: { azimuth: -76, polar: 82, focus: 186, size: 235, ahead: -6 },
    }),
  }),
  clip('deep-neck-flexor-hold', {
    view: 'side',
    ms: 5000,
    on: ['neck'],
    rig: {
      anchor: { bone: 'pelvis', x: 214 },
      hands: {
        L: { bone: 'spine', x: 27, y: -14 },
        R: { bone: 'spine', x: 28, y: -4 },
      },
    },
    camera: [126, 290, 230],
    frames: rep(
      {
        pelvisRot: -90,
        neckRot: 0,
        headRot: -6,
        tailRot: -140,
        ...both({ hip: 46, knee: 88 }),
      },
      {
        pelvisRot: -90,
        neckRot: 0,
        headRot: 16,
        tailRot: -140,
        ...both({ hip: 46, knee: 88 }),
      },
      { hold: 0.45 },
    ),
    depth: lying({
      camera: { azimuth: -70, polar: 74, focus: 55, size: 240, ahead: -62 },
      neckLift: 14,
      extra: () => BELLY_HANDS,
    }),
  }),
  clip('cervical-rotation', {
    view: 'front',
    ms: 5200,
    on: ['neck'],
    rig: seatedRig,
    scene: [chair],
    camera: HEAD_SHOT,
    frames: [
      [0, { ...SEATED, headTurn: -1 }, { face: 'focused' }],
      [0.15, { ...SEATED, headTurn: -1 }],
      [0.5, { ...SEATED, headTurn: 1 }],
      [0.65, { ...SEATED, headTurn: 1 }],
    ],
    still: 0.5,
    depth: headShot(headTurns(chairStance)),
  }),
  clip('neck-controlled-rotation', {
    view: 'front',
    ms: 6400,
    on: ['neck'],
    rig: upright,
    camera: [200, 130, 230],
    frames: [
      [0, { ...STANCE, headTurn: -1 }, { face: 'focused' }],
      [0.15, { ...STANCE, headTurn: -1 }],
      [0.5, { ...STANCE, headTurn: 1 }],
      [0.65, { ...STANCE, headTurn: 1 }],
    ],
    still: 0.5,
    depth: headShot(headTurns(uprightStance), { focus: 246 }),
  }),
  clip('upper-trap-stretch', {
    view: 'front',
    ms: 5200,
    on: ['neck', 'shoulders'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 284 },
      hands: { L: { bone: 'head', x: 28, y: -76 } },
      flipElbow: ['L'],
      armsOver: true,
    },
    scene: [chair],
    camera: HEAD_SHOT,
    frames: hold(
      { ...SEATED, neckRot: 14, headRot: 16, shoulderR: 12, elbowR: 10 },
      {},
      { neckRot: 18, headRot: 20 },
    ),
    depth: headShot([earToShoulder(0, 30), earToShoulder(0.45, 38)], {
      size: 255,
    }),
  }),
  clip('levator-scapulae-stretch', {
    view: 'front',
    ms: 5400,
    on: ['neck'],
    rig: {
      anchor: { bone: 'pelvis', x: 200, y: 284 },
      hands: { L: { bone: 'head', x: 30, y: -74 } },
      flipElbow: ['L'],
      armsOver: true,
    },
    scene: [chair],
    camera: HEAD_SHOT,
    frames: hold(
      {
        ...SEATED,
        neckRot: 12,
        headRot: 12,
        headTurn: 0.9,
        shoulderR: 12,
        elbowR: 10,
      },
      { face: 'zen-closed' },
      { neckRot: 16, headRot: 18 },
    ),
    depth: headShot([chinToArmpit(0, 0.85), chinToArmpit(0.45, 1)], {
      azimuth: 18,
      size: 255,
    }),
  }),
  clip('neck-isometric-four-way', {
    view: 'front',
    ms: 12000,
    on: ['neck'],
    rig: { ...upright, flipElbow: ['L', 'R'], armsOver: true },
    camera: [200, 130, 240],
    frames: [
      [
        0,
        STANCE,
        { hands: { R: { bone: 'head', x: -14, y: -72 } }, face: 'effort' },
      ],
      [0.18, STANCE, { hands: { R: { bone: 'head', x: -14, y: -72 } } }],
      [0.27, STANCE, { hands: { R: { bone: 'head', x: -48, y: -46 } } }],
      [0.45, STANCE, { hands: { R: { bone: 'head', x: -48, y: -46 } } }],
      [0.55, STANCE, { hands: { L: { bone: 'head', x: 48, y: -46 } } }],
      [0.72, STANCE, { hands: { L: { bone: 'head', x: 48, y: -46 } } }],
      [0.8, STANCE, { hands: { L: { bone: 'head', x: 30, y: -72 } } }],
      [0.92, STANCE, { hands: { L: { bone: 'head', x: 30, y: -72 } } }],
    ],
    still: 0.27,
    depth: facing({
      camera: { azimuth: -52, polar: 78, focus: 222, size: 255 },
      // El orden de las instrucciones: frente, un lado, nuca y el otro.
      extra: keys([
        [0, FOREHEAD],
        [0.18, FOREHEAD],
        [0.23, AROUND_FRONT],
        [0.28, RIGHT_SIDE],
        [0.43, RIGHT_SIDE],
        [0.48, AROUND_BACK],
        [0.53, NAPE],
        [0.67, NAPE],
        [0.74, BETWEEN],
        [0.81, LEFT_SIDE],
        [0.88, LEFT_SIDE],
        [0.94, BETWEEN],
      ]),
    }),
  }),
  clip('bottoms-up-carry', {
    view: 'side',
    ms: 1700,
    on: ['shoulders', 'wrists'],
    rig: walkRig,
    scene: [{ kind: 'kettlebell', side: 'R' }],
    frames: walk({
      shoulderR: 62,
      elbowR: 112,
      gripR: 1,
      shoulderL: 0,
      elbowL: 16,
    }),
    depth: standing({
      camera: { azimuth: -20 },
      toeOut: 4,
      // La pesa, por fuera de la cara.
      extra: () => ({ wrist: { R: 28 }, elbow: { R: 6 } }),
    }),
  }),
  clip('overhead-carry', {
    view: 'side',
    ms: 1700,
    on: ['shoulders'],
    rig: walkRig,
    scene: [{ kind: 'dumbbell', side: 'R' }],
    frames: walk({
      shoulderR: 174,
      elbowR: 4,
      gripR: 1,
      shoulderL: 0,
      elbowL: 16,
    }),
    depth: standing({
      camera: { azimuth: -20, focus: 188, size: 440 },
      toeOut: 4,
      width: { wrist: 40 },
      // Junto a la oreja, por fuera: la cabeza en 3D es más ancha.
      extra: () => ({
        hands: { R: { on: 'chest', to: [-58, 114, 6], tilt: 180 } },
      }),
    }),
  }),
  clip('grip-carry', {
    view: 'side',
    ms: 1600,
    on: ['wrists', 'shoulders'],
    rig: walkRig,
    scene: [
      { kind: 'dumbbell', side: 'L' },
      { kind: 'dumbbell', side: 'R' },
    ],
    frames: walk({ ...both({ shoulder: 4, elbow: 6, grip: 1 }) }, 'effort'),
    depth: standing({ toeOut: 4, width: { wrist: 48, elbow: 42 } }),
  }),
  clip('farmer-carry', {
    view: 'side',
    ms: 1800,
    on: ['wrists', 'lumbar'],
    rig: walkRig,
    scene: [
      { kind: 'kettlebell', side: 'L' },
      { kind: 'kettlebell', side: 'R' },
    ],
    frames: walk({ ...both({ shoulder: 2, elbow: 4, grip: 1 }), chestRot: -2 }),
    depth: standing({ toeOut: 4, width: { wrist: 48, elbow: 42 } }),
  }),
]
