import type {
  JointAngles,
  WolfAnimationClip,
  WolfKeyframe,
  WolfView,
} from '@/domain/mascot/types'
import type { Depth, Stance } from '@/domain/mascot/depth'
import { grounded } from '@/domain/mascot/skeleton'

/** Fotograma apoyado en el suelo: basta con describir los ángulos. */
function pose(
  view: WolfView,
  at: number,
  joints: Partial<JointAngles>,
  expression?: WolfKeyframe['expression'],
): WolfKeyframe {
  return { at, joints: grounded(joints, view), expression }
}

/** De pie y de frente, visto un poco de lado para que se note el volumen. */
const STANDING: Depth = {
  kind: 'front',
  camera: { azimuth: -18, polar: 82, focus: 168, size: 364 },
  toeOut: 14,
  forward: { knee: 4, ankle: 0, elbow: -10, wrist: 6 },
}

/** De pie, de frente, con un brazo en jarra. */
const REBEL: Partial<JointAngles> = {
  shoulderL: 46,
  elbowL: 98,
  wristL: 10,
  shoulderR: 14,
  elbowR: 6,
  hipL: 8,
  kneeL: 4,
  hipR: 10,
  kneeR: 2,
  headRot: -4,
}

const idleRebel: WolfAnimationClip = {
  id: 'floki-idle-rebel',
  depth: STANDING,
  view: 'front',
  cycleDurationMs: 4800,
  highlightJoints: [],
  keyframes: [
    pose('front', 0, REBEL, 'smirk-rebel'),
    pose('front', 0.4, {
      ...REBEL,
      breath: 0.8,
      headRot: 3,
      tailRot: -14,
      shoulderR: 18,
      earLRot: 8,
    }),
    pose('front', 0.74, { ...REBEL, headRot: -3, tailRot: 6 }, 'zen-closed'),
    pose('front', 0.77, { ...REBEL, headRot: -3, tailRot: 7 }, 'smirk-rebel'),
  ],
}

const TIRED: Partial<JointAngles> = {
  shoulderL: 7,
  shoulderR: 7,
  elbowL: 4,
  elbowR: 4,
  hipL: 4,
  hipR: 4,
  chestRot: 3,
  neckRot: 6,
  headRot: 9,
  earLRot: 42,
  earRRot: 42,
  tailRot: 34,
}

const idleTired: WolfAnimationClip = {
  id: 'floki-idle-tired',
  depth: STANDING,
  view: 'front',
  cycleDurationMs: 5600,
  highlightJoints: [],
  keyframes: [
    pose('front', 0, TIRED, 'sleepy'),
    pose('front', 0.45, {
      ...TIRED,
      breath: 1,
      headRot: 5,
      shoulderL: 11,
      shoulderR: 11,
    }),
    pose('front', 0.8, { ...TIRED, headRot: 13 }, 'zen-closed'),
    pose('front', 0.9, { ...TIRED, headRot: 11 }, 'sleepy'),
  ],
}

const tapWink: WolfAnimationClip = {
  id: 'floki-tap-wink',
  depth: STANDING,
  view: 'front',
  cycleDurationMs: 1300,
  highlightJoints: [],
  loop: false,
  stillAt: 0.4,
  keyframes: [
    pose('front', 0, REBEL, 'smirk-rebel'),
    pose(
      'front',
      0.3,
      {
        ...REBEL,
        shoulderR: 58,
        elbowR: -104,
        wristR: -14,
        headRot: -12,
        earRRot: -8,
        tailRot: -18,
      },
      'wink',
    ),
    pose('front', 0.65, {
      ...REBEL,
      shoulderR: 62,
      elbowR: -84,
      wristR: 10,
      headRot: -10,
      tailRot: 8,
    }),
    pose('front', 1, REBEL, 'smirk-rebel'),
  ],
}

const HOWL: Partial<JointAngles> = {
  spineRot: -8,
  chestRot: -10,
  neckRot: -22,
  headRot: -26,
  earLRot: -24,
  earRRot: -24,
  tailRot: 48,
  shoulderL: 122,
  elbowL: 14,
  shoulderR: 104,
  elbowR: 22,
  hipL: 6,
  kneeL: 6,
  hipR: -4,
  kneeR: 4,
}

const CROUCH: Partial<JointAngles> = {
  spineRot: 22,
  neckRot: -8,
  tailRot: 14,
  shoulderL: -32,
  shoulderR: -38,
  elbowL: 34,
  elbowR: 34,
  hipL: 62,
  kneeL: 84,
  ankleL: 22,
  hipR: 58,
  kneeR: 82,
  ankleR: 24,
}

/** Los ángulos a mitad de camino entre dos posturas. */
function halfway(
  a: Partial<JointAngles>,
  b: Partial<JointAngles>,
): Partial<JointAngles> {
  const names = Object.keys({ ...a, ...b }) as (keyof JointAngles)[]
  return Object.fromEntries(
    names.map((name) => [name, ((a[name] ?? 0) + (b[name] ?? 0)) / 2]),
  )
}

function lifted(frame: WolfKeyframe, height: number): WolfKeyframe {
  const joints = frame.joints as JointAngles
  return { ...frame, joints: { ...joints, pelvisY: joints.pelvisY - height } }
}

/**
 * En 3D el aullido se ve de frente: brazos en V, para no taparle la cara, y la
 * cabeza hacia atrás lo justo para que se le vea la lengua.
 */
const COILED: Stance = {
  at: 0,
  pelvis: [0, 100, -8],
  turn: [18, 0, 0],
  spine: [8, 0, 0],
  neck: [-8, 0, 0],
  head: [-10, 0, 0],
  tail: 14,
  arms: {
    L: { to: [48, 120, -26], bend: [0.4, 0, -1] },
    R: { to: [-48, 120, -26], bend: [-0.4, 0, -1] },
  },
  legs: {
    L: { to: [19, 13, 0], bend: [0.3, 0, 1], end: 'flat' },
    R: { to: [-19, 13, 0], bend: [-0.3, 0, 1], end: 'flat' },
  },
  expression: 'focused',
}
const HOWLING: Stance = {
  ...COILED,
  pelvis: [0, 130, 0],
  turn: [-3, 0, 0],
  spine: [-4, 0, 0],
  chest: [-4, 0, 0],
  neck: [-8, 0, 0],
  head: [-14, 0, 0],
  tail: 48,
  breath: 0.6,
  ears: [-22, -22],
  arms: {
    L: { to: [68, 278, 8], bend: [1, -0.2, 0.2] },
    R: { to: [-68, 278, 8], bend: [-1, -0.2, 0.2] },
  },
  expression: 'howl-happy',
}
const LEAPING: Stance = {
  ...HOWLING,
  pelvis: [0, 172, 0],
  arms: {
    L: { to: [72, 316, 8], bend: [1, -0.2, 0.2] },
    R: { to: [-72, 316, 8], bend: [-1, -0.2, 0.2] },
  },
  legs: {
    L: { to: [20, 66, -18], bend: [0.3, 0, 1], end: 'flat' },
    R: { to: [-20, 74, 2], bend: [-0.3, 0, 1], end: 'flat' },
  },
}
const HOWL_DEPTH: Depth = {
  kind: 'own',
  camera: { azimuth: -14, polar: 84, focus: 180, size: 392 },
  stances: [
    COILED,
    { ...LEAPING, at: 0.18 },
    { ...HOWLING, at: 0.36, pelvis: [0, 124, -2] },
    { ...HOWLING, at: 0.6, head: [-20, 0, 0], tail: 62, breath: 1 },
    { ...HOWLING, at: 0.82 },
  ],
}

const celebrateHowl: WolfAnimationClip = {
  id: 'floki-celebrate-howl',
  depth: HOWL_DEPTH,
  view: 'side',
  cycleDurationMs: 2400,
  highlightJoints: [],
  stillAt: 0.4,
  keyframes: [
    pose('side', 0, CROUCH, 'focused'),
    lifted(
      pose(
        'side',
        0.18,
        { ...HOWL, hipR: 24, kneeR: 60, hipL: -10, kneeL: 40 },
        'howl-happy',
      ),
      34,
    ),
    pose('side', 0.36, { ...HOWL, kneeL: 16, kneeR: 16, hipL: 14, hipR: 8 }),
    pose('side', 0.6, { ...HOWL, headRot: -34, tailRot: 66, breath: 0.6 }),
    pose('side', 0.82, HOWL),
    // A medio agacharse, apoyado: sin él, los pies se hundían al bajar.
    pose('side', 0.91, halfway(HOWL, CROUCH)),
  ],
}

/** Sentado de frente con las piernas cruzadas y las patas en las rodillas. */
const LOTUS: Partial<JointAngles> = {
  hipL: 76,
  kneeL: 152,
  ankleL: -20,
  hipR: 76,
  kneeR: 152,
  ankleR: -20,
  shoulderL: 34,
  elbowL: 14,
  shoulderR: 34,
  elbowR: 14,
  tailRot: 20,
}

const LOTUS_FULL: Partial<JointAngles> = {
  ...LOTUS,
  breath: 1,
  headRot: 0,
  neckRot: 0,
  shoulderL: 38,
  shoulderR: 38,
  earLRot: -6,
  earRRot: -6,
}

/** En 3D las piernas se cruzan de verdad y las manos descansan en las rodillas. */
const SEATED: Stance = {
  at: 0,
  pelvis: [0, 25, 0],
  turn: [2, 0, 0],
  spine: [4, 0, 0],
  chest: [4, 0, 0],
  neck: [-2, 0, 0],
  head: [2, 0, 0],
  tail: 18,
  ears: [8, 8],
  arms: {
    L: { to: [48, 32, 40], bend: [0.7, 0, -1] },
    R: { to: [-46, 32, 41], bend: [-0.7, 0, -1] },
  },
  legs: {
    L: { to: [-6, 12, 42], bend: [1, 0, 0] },
    R: { to: [6, 14, 27], bend: [-1, 0, 0] },
  },
  expression: 'zen-closed',
}
const FILLED: Stance = {
  ...SEATED,
  spine: [0, 0, 0],
  chest: [-2, 0, 0],
  neck: [2, 0, 0],
  breath: 1,
  ears: [-6, -6],
}
const SEATED_VIEW = { azimuth: 0, polar: 68, focus: 84, size: 292 } as const

const meditateLotus: WolfAnimationClip = {
  id: 'floki-meditate-lotus',
  depth: {
    kind: 'own',
    camera: SEATED_VIEW,
    stances: [SEATED, { ...FILLED, at: 0.42 }],
  },
  view: 'front',
  cycleDurationMs: 9000,
  highlightJoints: [],
  keyframes: [
    pose('front', 0, LOTUS, 'zen-closed'),
    pose('front', 0.42, { ...LOTUS_FULL, tailRot: 12 }),
  ],
}

/** Va con la respiración: 0 = sin aire, 1 = pecho lleno (`breathFullness`). */
const breatheCycle: WolfAnimationClip = {
  id: 'floki-breathe-cycle',
  depth: {
    kind: 'own',
    camera: SEATED_VIEW,
    stances: [
      { ...SEATED, spine: [6, 0, 0], ears: [14, 14] },
      { ...FILLED, at: 1 },
    ],
  },
  view: 'front',
  cycleDurationMs: 8000,
  highlightJoints: ['thoracic'],
  loop: false,
  stillAt: 1,
  keyframes: [
    pose('front', 0, { ...LOTUS, earLRot: 14, earRRot: 14 }, 'zen-closed'),
    pose('front', 1, {
      ...LOTUS_FULL,
      shoulderL: 62,
      elbowL: 34,
      shoulderR: 62,
      elbowR: 34,
    }),
  ],
}

const SUPINE: Partial<JointAngles> = {
  pelvisX: 214,
  pelvisRot: -90,
  neckRot: 6,
  headRot: 6,
  shoulderL: -14,
  elbowL: 10,
  shoulderR: 22,
  elbowR: 58,
  hipL: 6,
  kneeL: 10,
  hipR: 44,
  kneeR: 86,
  ankleR: -20,
  tailRot: -140,
}

const restSupine: WolfAnimationClip = {
  id: 'floki-rest-supine',
  depth: {
    kind: 'profile',
    camera: { azimuth: -58, polar: 70, focus: 46, size: 372 },
    toeOut: 8,
    neckLift: 4,
    width: { knee: 18, ankle: 17, elbow: 44, wrist: 40 },
  },
  view: 'side',
  cycleDurationMs: 7600,
  highlightJoints: [],
  keyframes: [
    pose('side', 0, SUPINE, 'zen-closed'),
    pose('side', 0.42, { ...SUPINE, breath: 1, shoulderR: 26, headRot: 4 }),
  ],
}

/** Animaciones de estado y de Calma. */
export const WOLF_CLIPS: readonly WolfAnimationClip[] = [
  idleRebel,
  idleTired,
  tapWink,
  celebrateHowl,
  meditateLotus,
  breatheCycle,
  restSupine,
]
