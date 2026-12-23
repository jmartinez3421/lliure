import type {
  JointAngles,
  WolfAnimationClip,
  WolfKeyframe,
  WolfView,
} from '@/domain/mascot/types'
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

function lifted(frame: WolfKeyframe, height: number): WolfKeyframe {
  const joints = frame.joints as JointAngles
  return { ...frame, joints: { ...joints, pelvisY: joints.pelvisY - height } }
}

const celebrateHowl: WolfAnimationClip = {
  id: 'floki-celebrate-howl',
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

const meditateLotus: WolfAnimationClip = {
  id: 'floki-meditate-lotus',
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
