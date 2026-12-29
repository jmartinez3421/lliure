import type { LimbKey, Stance } from '../../domain/mascot/depth'
import type { WolfAnimationClip } from '../../domain/mascot/types'
import { FOOT, HAND, both, clip, hold, type Pose, type Frame } from './build'
import { lying, swell } from './depth-presets'
import { NINETY } from './hips'
import { LYING, QUAD, lyingRig, opened, quadRig } from './spine'
import { ninetyStance, onSide, uprightStance } from './stances'

/** Postura mantenida en 3D: solo respira. */
const still = (stance: Stance): readonly Stance[] => [
  { ...stance, at: 0, breath: 0 },
  { ...stance, at: 0.45, breath: 1 },
]
/** Entra en la postura, la mantiene y vuelve un poco. */
const settle = (
  stance: (depth: number) => Omit<Stance, 'at'>,
): readonly Stance[] => [
  { ...stance(0), at: 0, breath: 0 },
  { ...stance(1), at: 0.4, breath: 1 },
  { ...stance(1), at: 0.75, breath: 0 },
]
/** Rodilla en el suelo con el empeine apoyado. */
const kneeling = (x: number, z: number): LimbKey => ({
  to: [x, 11, z],
  bend: [Math.sign(x) * 0.1, -0.4, 1],
  end: 'flat',
  yaw: 0,
  pitch: 152,
})
const palm = (to: LimbKey['to'], yaw = 0): LimbKey => ({
  to,
  bend: [Math.sign(to[0]) * 0.5, 0.3, -0.8],
  end: 'palm',
  yaw,
})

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
  legs: { L: kneeling(18, -112), R: kneeling(-22, -112) },
  expression: 'smirk-rebel',
}
/** Rodillas a un lado, pecho al techo y brazos en cruz. */
const TWIST: Stance = {
  ...opened(0, 1, [104, 31, -26]),
  expression: 'smirk-rebel',
}

/** Paloma: la derecha doblada delante y la izquierda larga detrás. */
const pigeon = (deep: number): Omit<Stance, 'at'> => ({
  pelvis: [0, 31, -14],
  turn: [32 + 10 * deep, 0, 0],
  spine: [6 + 6 * deep, 0, 0],
  neck: [-16 - 10 * deep, 0, 0],
  tail: 20,
  arms: { L: palm([30, 9, 56 + 14 * deep]), R: palm([-34, 9, 56 + 14 * deep]) },
  legs: {
    L: { ...kneeling(15, -127), bend: [0, -1, 0.1] },
    R: { to: [14, 12, 42], bend: [-1, 0.05, 0.5] },
  },
  expression: 'smirk-rebel',
})
/** Rana: rodillas anchas y antebrazos en el suelo; la cadera va atrás. */
const frog = (deep: number): Omit<Stance, 'at'> => {
  const knee = (side: 1 | -1): LimbKey => ({
    to: [side * 62, 11, -104],
    bend: [side, -0.35, 0.35],
    end: 'flat',
    yaw: side * 40,
    pitch: 140,
  })
  const arm = (side: 1 | -1): LimbKey => ({
    to: [side * 24, 9, 74 - 10 * deep],
    bend: [side * 0.2, -1, -0.3],
    end: 'palm',
    yaw: 0,
  })
  return {
    pelvis: [0, 46, -46 - 14 * deep],
    turn: [82, 0, 0],
    neck: [-34, 0, 0],
    head: [-12, 0, 0],
    tail: 0,
    arms: { L: arm(1), R: arm(-1) },
    legs: { L: knee(1), R: knee(-1) },
    expression: 'smirk-rebel',
  }
}
/** Mariposa: plantas juntas, rodillas fuera y el tronco que se inclina. */
const butterfly = (deep: number): Omit<Stance, 'at'> => {
  const leg = (side: 1 | -1): LimbKey => ({
    to: [side * 7, 13, 36],
    bend: [side, 0.12 - 0.08 * deep, 0.1],
  })
  const arm = (side: 1 | -1): LimbKey => ({
    to: [side * 13, 26, 44],
    bend: [side, 0.1, -0.3],
  })
  return {
    pelvis: [0, 25, -16],
    turn: [14 + 14 * deep, 0, 0],
    spine: [4 + 4 * deep, 0, 0],
    neck: [-8 - 6 * deep, 0, 0],
    tail: 18,
    arms: { L: arm(1), R: arm(-1) },
    legs: { L: leg(1), R: leg(-1) },
    expression: 'smirk-rebel',
  }
}
/** Lagarto: pie izquierdo por fuera de las manos, pierna derecha larga. */
const lizard = (deep: number): Omit<Stance, 'at'> => ({
  pelvis: [0, 62 - 8 * deep, -24 + 4 * deep],
  turn: [64, 0, 0],
  spine: [4, 0, 0],
  neck: [-26, 0, 0],
  head: [-10, 0, 0],
  tail: 4,
  arms: { L: palm([8, 9, 54]), R: palm([-32, 9, 54]) },
  legs: {
    L: { to: [36, 13, 34], bend: [0.35, 1, 0.5], end: 'flat', yaw: 14 },
    R: kneeling(-16, -122),
  },
  expression: 'smirk-rebel',
})
/** De pie, el talón derecho al glúteo; la otra mano, en la pared. */
const quadStand = (deep: number): Omit<Stance, 'at'> => ({
  ...uprightStance(),
  pelvis: [0, 129, 0],
  turn: [-2 * deep, 0, 0],
  tail: 24,
  arms: {
    L: { to: [30, 182, 76], bend: [0.4, -1, 0], tilt: 172 },
    R: { to: [-24, 131, -38], bend: [-0.5, 0, -1] },
  },
  legs: {
    L: uprightStance().legs.L,
    R: { to: [-15, 119 + 2 * deep, -34], bend: [0, -1, 0.35 - 0.3 * deep] },
  },
  expression: 'smirk-rebel',
})
/** Medio spagat: rodilla derecha en el suelo y pierna izquierda larga. */
const halfSplit = (deep: number): Omit<Stance, 'at'> => ({
  pelvis: [0, 74 - 4 * deep, -34 - 8 * deep],
  turn: [34 + 18 * deep, 0, 0],
  spine: [4 * deep, 0, 0],
  neck: [-16 - 8 * deep, 0, 0],
  tail: 8,
  arms: {
    L: { to: [22, 52 - 6 * deep, 16 + 12 * deep], bend: [1, 0.2, -0.6] },
    R: { to: [2, 55 - 6 * deep, 13 + 14 * deep], bend: [-1, 0.2, -0.6] },
  },
  legs: {
    L: { to: [16, 13, 50], bend: [0, 1, 0.3], end: 'flat', yaw: 6, pitch: -52 },
    R: kneeling(-16, -88),
  },
  expression: 'smirk-rebel',
})
/** Sentado con las piernas abiertas: las manos avanzan. */
const straddle = (deep: number): Omit<Stance, 'at'> => {
  const leg = (side: 1 | -1): LimbKey => ({
    to: [side * 82, 14, 60],
    bend: [side * 0.2, 1, 0],
    end: 'flat',
    yaw: side * 40,
    pitch: -68,
  })
  return {
    pelvis: [0, 25, -22],
    turn: [34 + 12 * deep, 0, 0],
    spine: [6 + 6 * deep, 0, 0],
    neck: [-18 - 10 * deep, 0, 0],
    tail: 20,
    arms: {
      L: palm([20, 9, 52 + 14 * deep]),
      R: palm([-20, 9, 52 + 14 * deep]),
    },
    legs: { L: leg(1), R: leg(-1) },
    expression: 'smirk-rebel',
  }
}
/** Esfinge: boca abajo, antebrazos en el suelo y el pecho arriba. */
const sphinx = (deep: number): Omit<Stance, 'at'> => {
  const arm = (side: 1 | -1): LimbKey => ({
    to: [side * 28, 9, 84],
    bend: [side * 0.2, -1, -0.4],
    end: 'palm',
    yaw: 0,
  })
  const leg = (side: 1 | -1): LimbKey => ({
    to: [side * 16, 11, -146],
    bend: [0, -1, 0.1],
    end: 'flat',
    yaw: 0,
    pitch: 152,
  })
  return {
    pelvis: [0, 24, -30],
    turn: [84, 0, 0],
    spine: [-14 - 4 * deep, 0, 0],
    chest: [-14 - 6 * deep, 0, 0],
    neck: [-26, 0, 0],
    head: [-10, 0, 0],
    tail: 10,
    arms: { L: arm(1), R: arm(-1) },
    legs: { L: leg(1), R: leg(-1) },
    expression: 'smirk-rebel',
  }
}
/** Cachorro: cadera sobre las rodillas y el pecho que baja con los brazos largos. */
const puppy = (deep: number): Omit<Stance, 'at'> => ({
  pelvis: [0, 72, -46],
  turn: [104 + 8 * deep, 0, 0],
  spine: [-4, 0, 0],
  chest: [-4 - 6 * deep, 0, 0],
  neck: [-26, 0, 0],
  head: [-16, 0, 0],
  tail: 0,
  arms: { L: palm([32, 9, 102]), R: palm([-32, 9, 102]) },
  legs: { L: kneeling(16, -104), R: kneeling(-16, -104) },
  expression: 'smirk-rebel',
})
/** De lado a la pared, antebrazo derecho apoyado; el pecho gira al otro lado. */
const pec = (deep: number): Omit<Stance, 'at'> => ({
  pelvis: [0, 129, 0],
  turn: [0, 92 + 10 * deep, 0],
  spine: [0, 4 * deep, 0],
  chest: [0, 12 * deep, 0],
  tail: 8,
  arms: {
    L: { to: [10, 124, -40], bend: [-1, 0, -0.4] },
    R: { to: [-12, 246, 62], bend: [-0.3, -0.6, 1] },
  },
  legs: {
    L: { to: [16, 13, -18], bend: [1, 0, -0.1], end: 'flat', yaw: 86 },
    R: { to: [-14, 13, 16], bend: [1, 0, 0.1], end: 'flat', yaw: 94 },
  },
  expression: 'smirk-rebel',
})
/** Manos en la pared, cadera atrás y la cabeza entre los brazos. */
const wallLat = (deep: number): Omit<Stance, 'at'> => {
  const arm = (side: 1 | -1): LimbKey => ({
    to: [side * 36, 158, 92],
    bend: [side, -0.4, 0],
    tilt: 172,
  })
  const leg = (side: 1 | -1): LimbKey => ({
    to: [side * 16, 13, -50],
    bend: [side * 0.1, 0, 1],
    end: 'flat',
    yaw: side * 6,
  })
  return {
    pelvis: [0, 126 - 2 * deep, -60 - 6 * deep],
    turn: [76 + 8 * deep, 0, 0],
    spine: [0, 0, 0],
    chest: [-4 * deep, 0, 0],
    neck: [50, 0, 0],
    head: [28, 0, 0],
    tail: 10,
    arms: { L: arm(1), R: arm(-1) },
    legs: { L: leg(1), R: leg(-1) },
    expression: 'smirk-rebel',
  }
}
/** Sentado sobre los talones con los dedos de los pies doblados. */
const toeSit = (deep: number): Omit<Stance, 'at'> => {
  const leg = (side: 1 | -1): LimbKey => ({
    to: [side * 15, 29, -46],
    bend: [0, -0.5, 1],
    end: 'flat',
    yaw: 0,
    pitch: 78,
  })
  const arm = (side: 1 | -1): LimbKey => ({
    to: [side * 20, 58, -14],
    bend: [side, 0, -0.6],
  })
  return {
    pelvis: [0, 66 - 3 * deep, -40 - 2 * deep],
    turn: [8 - 6 * deep, 0, 0],
    tail: 50,
    toes: { L: 74, R: 74 },
    arms: { L: arm(1), R: arm(-1) },
    legs: { L: leg(1), R: leg(-1) },
    expression: deep ? 'effort' : 'focused',
  }
}
/** Inclinación lateral de pie: el brazo derecho pasa por encima. */
const sideBend = (deep: number): Omit<Stance, 'at'> => ({
  ...uprightStance(),
  pelvis: [-7 * deep, 129, 0],
  turn: [0, 0, 0],
  spine: [0, 0, -14 * deep],
  chest: [0, 0, -18 * deep],
  neck: [0, 0, -4 * deep],
  arms: {
    L: { on: 'pelvis', to: [28, 8, 8], bend: [1, 0.2, -0.4] },
    R: { on: 'chest', to: [-52, 114, 8], bend: [-1, 0, 0] },
  },
  expression: 'smirk-rebel',
})

/** Boca arriba en el dibujo. */
const SUPINE: Pose = {
  pelvisRot: -90,
  neckRot: 4,
  headRot: 14,
  tailRot: -140,
  ...both({ shoulder: -8, elbow: 6 }),
}
const FLOOR = { anchor: { bone: 'pelvis', x: 214 } } as const
const floorHands = (x: number) =>
  ({
    hands: { L: [x + 6, HAND], R: [x, HAND] },
    palms: { L: 'floor', R: 'floor' },
  }) as const
/** Sentado en el suelo, de frente. */
const seatRig = { anchor: { bone: 'pelvis', x: 200 } } as const
const seated: Pose = both({ shoulder: 14, elbow: 24, forearmLen: 0.7 })
const breathing = (pose: Pose, deeper: Pose = {}): Frame[] =>
  hold(pose, {}, deeper)

/** Posturas mantenidas: las que ganan rango y las que cierran el día. */
export const stretchClips: readonly WolfAnimationClip[] = [
  clip('ninety-ninety-hold', {
    view: 'front',
    ms: 6000,
    on: ['hips'],
    rig: { anchor: { bone: 'pelvis', x: 214 } },
    frames: breathing({ ...NINETY, ...both({ shoulder: 34, elbow: 60 }) }),
    depth: {
      kind: 'own',
      camera: { azimuth: 4, polar: 60, focus: 84, size: 330 },
      stances: still(ninetyStance({ expression: 'smirk-rebel' })),
    },
  }),
  clip('side-childs-pose', {
    view: 'side',
    ms: 6000,
    on: ['thoracic', 'shoulders'],
    rig: quadRig,
    frames: breathing({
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
    frames: breathing({
      ...LYING,
      shoulderL: 120,
      upperArmLenL: 0.85,
      forearmLenL: 0.8,
      torsoTurn: 1,
      headTurn: 1,
    }),
    depth: onSide(still(TWIST)),
  }),
  clip('pigeon-stretch', {
    view: 'side',
    ms: 6400,
    on: ['hips'],
    rig: { ...FLOOR, anchor: { bone: 'pelvis', x: 180 }, ...floorHands(250) },
    frames: breathing(
      {
        pelvisRot: 26,
        neckRot: -12,
        tailRot: -20,
        ...both({ shoulder: 20 }),
        hipR: 104,
        kneeR: 120,
        thighLenR: 0.8,
        shinLenR: 0.5,
        hipL: -38,
        kneeL: 4,
        ankleL: -62,
      },
      { pelvisRot: 32 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -72, polar: 58, focus: 58, size: 360 },
      stances: settle(pigeon),
    },
  }),
  clip('frog-stretch', {
    view: 'side',
    ms: 6400,
    on: ['hips'],
    rig: quadRig,
    frames: breathing(
      {
        ...QUAD,
        pelvisRot: 74,
        ...both({ hip: 92, knee: 104, ankle: -62, thighLen: 0.72 }),
      },
      both({ hip: 100, knee: 112 }),
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: 138, polar: 44, focus: 36, size: 340 },
      stances: settle(frog),
    },
  }),
  clip('butterfly-stretch', {
    view: 'front',
    ms: 6000,
    on: ['hips'],
    rig: seatRig,
    frames: breathing({
      ...seated,
      ...both({ hip: 82, knee: 150, thighLen: 0.95, shinLen: 0.85 }),
    }),
    depth: {
      kind: 'own',
      camera: { azimuth: -22, polar: 60, focus: 78, size: 310 },
      stances: settle(butterfly),
    },
  }),
  clip('lizard-stretch', {
    view: 'side',
    ms: 6400,
    on: ['hips'],
    rig: {
      anchor: { bone: 'pelvis', x: 170, y: 292 },
      feet: { L: [248, FOOT], R: [78, FOOT] },
      flat: ['L'],
      ...floorHands(254),
    },
    frames: breathing({
      pelvisRot: 46,
      neckRot: -26,
      ankleR: -62,
    }),
    depth: {
      kind: 'own',
      camera: { azimuth: -42, polar: 66, focus: 62, size: 370 },
      stances: settle(lizard),
    },
  }),
  clip('standing-quad-stretch', {
    view: 'side',
    ms: 5600,
    on: ['knees', 'hips'],
    rig: {
      anchor: { bone: 'footL', x: 196 },
      flat: ['L'],
      hands: { L: [276, 180], R: { bone: 'shinR', x: 4, y: -10 } },
      palms: { L: 'wall' },
    },
    scene: [{ kind: 'wall', x: 286, facing: 'left' }],
    frames: breathing({ hipR: -4, kneeR: 146 }, { hipR: -10 }),
    depth: {
      kind: 'own',
      camera: { azimuth: -96, polar: 78, focus: 150, size: 385 },
      stances: settle(quadStand),
    },
  }),
  clip('supine-hamstring-stretch', {
    view: 'side',
    ms: 6000,
    on: ['hips'],
    rig: {
      ...FLOOR,
      hands: {
        L: { bone: 'thighR', x: -14, y: 44 },
        R: { bone: 'thighR', x: -14, y: 40 },
      },
    },
    frames: breathing(
      { ...SUPINE, hipL: 2, kneeL: 2, hipR: 82, kneeR: 14, ankleR: 8 },
      { hipR: 92, kneeR: 8 },
    ),
    depth: lying({
      camera: { azimuth: -62, polar: 68, focus: 74, size: 370 },
      extra: () => ({
        head: [-6, 0, 0],
        hands: {
          L: { to: [2, 62, 6], bend: [1, 0, 0.2] },
          R: { to: [-30, 62, 6], bend: [-1, 0, 0.2] },
        },
      }),
    }),
  }),
  clip('half-split-stretch', {
    view: 'side',
    ms: 6000,
    on: ['hips', 'knees'],
    rig: {
      anchor: { bone: 'shinR', x: 150 },
      feet: { L: [264, 346] },
      hands: {
        L: { bone: 'shinL', x: 4, y: -8 },
        R: { bone: 'shinL', x: 4, y: -4 },
      },
    },
    frames: breathing(
      { pelvisRot: 40, hipR: 30, kneeR: 82, ankleR: -62, neckRot: -20 },
      { pelvisRot: 48, hipR: 36 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -54, polar: 72, focus: 84, size: 350 },
      stances: settle(halfSplit),
    },
  }),
  clip('seated-straddle-stretch', {
    view: 'front',
    ms: 6400,
    on: ['hips'],
    rig: seatRig,
    frames: breathing({
      ...seated,
      ...both({ hip: 84, knee: 2, thighLen: 0.95, shinLen: 0.95 }),
    }),
    depth: {
      kind: 'own',
      camera: { azimuth: -20, polar: 58, focus: 64, size: 380 },
      stances: settle(straddle),
    },
  }),
  clip('sphinx-stretch', {
    view: 'side',
    ms: 6000,
    on: ['lumbar', 'thoracic'],
    rig: { anchor: { bone: 'pelvis', x: 170 }, ...floorHands(276) },
    frames: breathing(
      {
        pelvisRot: 84,
        spineRot: -24,
        chestRot: -22,
        neckRot: -10,
        tailRot: -20,
        ...both({ hip: -2, knee: 4, ankle: -62 }),
      },
      { chestRot: -26 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -56, polar: 70, focus: 56, size: 370 },
      stances: settle(sphinx),
    },
  }),
  clip('puppy-stretch', {
    view: 'side',
    ms: 6000,
    on: ['shoulders', 'thoracic'],
    rig: { ...quadRig, hands: { L: [300, HAND], R: [294, HAND] } },
    frames: breathing(
      {
        ...QUAD,
        pelvisRot: 94,
        neckRot: -30,
        headRot: -20,
        ...both({ hip: 94, knee: 90, ankle: -62 }),
      },
      { chestRot: -6 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -58, polar: 70, focus: 56, size: 370 },
      stances: settle(puppy),
    },
  }),
  clip('wall-pec-stretch', {
    view: 'side',
    ms: 5600,
    on: ['shoulders'],
    rig: {
      anchor: { bone: 'footL', x: 190 },
      flat: ['L', 'R'],
      feet: { R: [206, FOOT] },
      hands: { R: [262, 138] },
      palms: { R: 'wall' },
    },
    scene: [{ kind: 'wall', x: 276, facing: 'left' }],
    frames: breathing({ shoulderL: 4, elbowL: 12 }, { chestRot: -4 }),
    depth: {
      kind: 'own',
      camera: { azimuth: -118, polar: 76, focus: 158, size: 400 },
      stances: settle(pec),
    },
  }),
  clip('wall-lat-stretch', {
    view: 'side',
    ms: 5600,
    on: ['shoulders', 'thoracic'],
    rig: {
      anchor: { bone: 'footR', x: 122 },
      feet: { L: [128, FOOT] },
      flat: ['L', 'R'],
      hands: { L: [292, 178], R: [292, 184] },
      palms: { L: 'wall', R: 'wall' },
    },
    scene: [{ kind: 'wall', x: 306, facing: 'left' }],
    frames: breathing(
      { pelvisRot: 60, hipR: 62, kneeR: 8, neckRot: 46, headRot: 24 },
      { pelvisRot: 70, hipR: 72 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -62, polar: 76, focus: 105, size: 370 },
      stances: settle(wallLat),
    },
  }),
  clip('kneeling-toe-stretch', {
    view: 'side',
    ms: 5600,
    on: ['ankles'],
    rig: {
      anchor: { bone: 'shinR', x: 214 },
      hands: {
        L: { bone: 'thighL', x: 14, y: 40 },
        R: { bone: 'thighR', x: 14, y: 40 },
      },
    },
    frames: breathing(
      {
        pelvisRot: 6,
        ...both({ hip: 68, knee: 128, ankle: 34, toe: 70 }),
      },
      { pelvisRot: 0 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -100, polar: 78, focus: 100, size: 370 },
      stances: settle(toeSit),
    },
  }),
  clip('knees-to-chest-stretch', {
    view: 'side',
    ms: 6000,
    on: ['lumbar', 'hips'],
    rig: {
      ...FLOOR,
      hands: {
        L: { bone: 'shinL', x: 10, y: 2 },
        R: { bone: 'shinR', x: 10, y: 2 },
      },
    },
    frames: breathing(
      { ...SUPINE, ...both({ hip: 112, knee: 126 }) },
      both({ hip: 120 }),
    ),
    depth: lying({
      camera: { azimuth: -58, polar: 68, focus: 52, size: 345 },
      extra: (at) => ({
        head: [-6, 0, 0],
        shift: [0, 0.6 * swell(at), 0],
      }),
    }),
  }),
  clip('standing-side-bend-stretch', {
    view: 'front',
    ms: 5600,
    on: ['thoracic', 'shoulders'],
    rig: {
      anchor: { bone: 'pelvis', x: 200 },
      hands: { L: { bone: 'pelvis', x: 26, y: -8 } },
    },
    frames: breathing(
      { spineRot: 12, chestRot: 14, neckRot: 4, shoulderR: 158, elbowR: 6 },
      { chestRot: 18 },
    ),
    depth: {
      kind: 'own',
      camera: { azimuth: -8, polar: 80, focus: 160, size: 400 },
      stances: settle(sideBend),
    },
  }),
]
