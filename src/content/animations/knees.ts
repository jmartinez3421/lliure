import type { SceneProp } from '../../domain/mascot/types'
import { ON_HIPS, standing } from './depth-presets'
import { FOOT, both, clip, hold, rep, type Pose } from './build'

/** Escalón de 28 unidades: el pie de apoyo (R) queda encima. */
const step: SceneProp = { kind: 'box', x: 96, y: 334, w: 108, h: 28 }
const stepRig = {
  anchor: { bone: 'footR', x: 172, y: 321 },
  flat: ['R'],
} as const

/** Más aire por arriba para quien se sube a algo o salta. */
const HEADROOM = [200, 188, 424] as const

const ON_STEP: Pose = {
  pelvisRot: 4,
  hipR: 10,
  kneeR: 12,
  hipL: 24,
  kneeL: 26,
  ...both({ shoulder: 30, elbow: 40 }),
}

export const kneeClips = [
  clip('reverse-nordic', {
    view: 'side',
    ms: 5000,
    on: ['knees'],
    rig: {
      anchor: { bone: 'shinR', x: 224 },
      hands: {
        L: { bone: 'chest', x: 20, y: -8 },
        R: { bone: 'chest', x: 18, y: -4 },
      },
    },
    frames: rep(
      both({ hip: 0, knee: 90, ankle: -62 }),
      {
        pelvisRot: -36,
        neckRot: 14,
        ...both({ hip: 0, knee: 126, ankle: -62 }),
      },
      { to: { face: 'effort' } },
    ),
    depth: standing({
      camera: { azimuth: -62, focus: 125, size: 370 },
      toeOut: 0,
      // Brazos cruzados sobre el pecho.
      extra: () => ({
        hands: {
          L: { on: 'chest', to: [-12, 20, 27], bend: [1, -0.6, 0.2] },
          R: { on: 'chest', to: [12, 26, 25], bend: [-1, -0.6, 0.2] },
        },
      }),
    }),
  }),
  clip('nordic-hamstring-curl-assisted', {
    view: 'side',
    ms: 5000,
    on: ['knees', 'hips'],
    rig: { anchor: { bone: 'shinR', x: 120 } },
    frames: [
      [
        0,
        both({ hip: 2, knee: 92, ankle: -62, shoulder: 40, elbow: 90 }),
        { face: 'focused' },
      ],
      [
        0.5,
        {
          pelvisRot: 56,
          neckRot: -18,
          ...both({ hip: 6, knee: 40, ankle: -62, shoulder: 62, elbow: 60 }),
        },
        { face: 'effort' },
      ],
      [
        0.62,
        {
          pelvisRot: 60,
          neckRot: -20,
          ...both({ hip: 6, knee: 36, ankle: -62, shoulder: 62, elbow: 50 }),
        },
      ],
    ],
    depth: standing({
      camera: { azimuth: -62, focus: 105, size: 360 },
      toeOut: 0,
    }),
  }),
  clip('terminal-knee-extension', {
    view: 'side',
    ms: 4000,
    on: ['knees'],
    rig: {
      anchor: { bone: 'footR', x: 190 },
      flat: ['L', 'R'],
      feet: { L: [172, FOOT] },
      hands: {
        L: { bone: 'pelvis', x: 18, y: -16 },
        R: { bone: 'pelvis', x: 14, y: -14 },
      },
    },
    scene: [
      { kind: 'wall', x: 330, facing: 'left' },
      { kind: 'band', from: { bone: 'shinR', x: -10, y: 0 }, to: [330, 292] },
    ],
    frames: rep(
      { hipR: 16, kneeR: 34 },
      { hipR: 0, kneeR: 0 },
      { hold: 0.4, to: { face: 'effort' } },
    ),
    depth: standing({
      extra: () => ({ palms: ON_HIPS }),
      camera: { azimuth: -88 },
      toeOut: 2,
    }),
  }),
  clip('step-down-slow', {
    view: 'side',
    ms: 4800,
    on: ['knees'],
    rig: stepRig,
    camera: HEADROOM,
    scene: [step],
    frames: [
      [0, ON_STEP, { face: 'focused' }],
      [
        0.6,
        {
          pelvisRot: 14,
          hipR: 73,
          kneeR: 97,
          ...both({ shoulder: 50, elbow: 30 }),
        },
        { feet: { L: [214, FOOT] } },
      ],
      [
        0.7,
        {
          pelvisRot: 14,
          hipR: 73,
          kneeR: 97,
          ...both({ shoulder: 50, elbow: 30 }),
        },
        { feet: { L: [214, FOOT] } },
      ],
    ],
    still: 0.6,
    depth: standing({
      camera: { azimuth: -46, focus: 172, size: 410 },
      toeOut: 2,
    }),
  }),
  clip('deceleration-step-down', {
    view: 'side',
    ms: 3800,
    on: ['knees', 'hips'],
    rig: stepRig,
    camera: HEADROOM,
    scene: [step],
    frames: [
      [0, { ...ON_STEP, hipL: 10, kneeL: 40 }, { face: 'focused' }],
      [
        0.55,
        {
          pelvisRot: 28,
          neckRot: -12,
          hipR: 88,
          kneeR: 104,
          ...both({ shoulder: -20, elbow: 40 }),
        },
        { feet: { L: [218, FOOT] } },
      ],
    ],
    depth: standing({
      camera: { azimuth: -46, focus: 172, size: 410 },
      toeOut: 2,
    }),
  }),
  clip('spanish-squat-isometric', {
    view: 'side',
    ms: 5000,
    on: ['knees'],
    rig: {
      anchor: { bone: 'pelvis', x: 147, y: 264 },
      feet: { L: [198, FOOT], R: [192, FOOT] },
      flat: ['L', 'R'],
    },
    scene: [
      { kind: 'wall', x: 340, facing: 'left' },
      { kind: 'band', from: { bone: 'shinL', x: -10, y: 4 }, to: [340, 300] },
      { kind: 'band', from: { bone: 'shinR', x: -10, y: 4 }, to: [340, 300] },
    ],
    frames: hold(both({ shoulder: 78, elbow: 12 }), { face: 'effort' }),
    depth: standing({
      camera: { azimuth: -84, focus: 130, size: 360 },
      toeOut: 6,
    }),
  }),
]
