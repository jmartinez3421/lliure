import { describe, expect, it } from 'vitest'
import { sampleClip } from '@/domain/mascot/interpolate'
import {
  GROUND_Y,
  ZERO_POSE,
  resolveRig,
  solveSkeleton,
} from '@/domain/mascot/skeleton'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { clipIssues } from '@/domain/mascot/validate'

const squat: WolfAnimationClip = {
  id: 'prueba',
  view: 'side',
  cycleDurationMs: 2000,
  highlightJoints: ['hips'],
  rig: {
    anchor: { bone: 'footR', x: 180 },
    flat: ['L', 'R'],
    hands: { L: [240, 200], R: [240, 200] },
  },
  keyframes: [
    { at: 0, joints: {} },
    {
      at: 0.5,
      joints: { hipL: 80, kneeL: 100, hipR: 80, kneeR: 100, pelvisRot: 15 },
    },
  ],
}

describe('apoyos', () => {
  it('pies y manos no patinan durante el ciclo', () => {
    for (const at of [0, 0.2, 0.35, 0.5, 0.8]) {
      const { joints } = sampleClip(squat, at)
      const { bones, bounds } = solveSkeleton(joints, 'side')
      expect(bones.footR.x).toBeCloseTo(180, 1)
      expect(bones.footR.rot).toBeCloseTo(0, 5)
      expect(bones.pawR.x).toBeCloseTo(240, 1)
      expect(bones.pawR.y).toBeCloseTo(200, 1)
      expect(bounds.bottom).toBeCloseTo(GROUND_Y, 1)
    }
  })

  it('si el punto queda lejos, el brazo se estira hacia él', () => {
    const pose = resolveRig(ZERO_POSE, 'side', {
      anchor: { bone: 'footR', x: 100 },
      hands: { R: [390, 150] },
    })
    expect(pose.elbowR).toBeCloseTo(0, 5)
    expect(pose.shoulderR).toBeGreaterThan(70)
  })

  it('colgado de un punto fijo no toca el suelo', () => {
    const pose = resolveRig(
      { ...ZERO_POSE, shoulderL: 170, shoulderR: 170 },
      'front',
      { anchor: { bone: 'pawR', x: 160, y: 40 } },
    )
    const { bones, bounds } = solveSkeleton(pose, 'front')
    expect(bones.pawR.y).toBeCloseTo(40, 5)
    expect(bounds.bottom).toBeLessThan(GROUND_Y)
  })

  it('un salto separa los pies del suelo', () => {
    const pose = resolveRig({ ...ZERO_POSE, lift: 30 }, 'side', {
      anchor: { bone: 'pelvis', x: 200 },
    })
    expect(solveSkeleton(pose, 'side').bounds.bottom).toBeCloseTo(
      GROUND_Y - 30,
      5,
    )
  })
})

describe('validación de clips', () => {
  it('acepta un clip correcto', () => {
    expect(clipIssues(squat, ['hip-adductors'])).toEqual([])
  })

  it.each<[string, Partial<WolfAnimationClip>]>([
    ['no tiene fotogramas', { keyframes: [] }],
    [
      'los fotogramas deben empezar en 0 y crecer hasta 1',
      { keyframes: [{ at: 0.2, joints: {} }] },
    ],
    [
      'kneeR fuera de límites',
      { rig: undefined, keyframes: [{ at: 0, joints: { kneeR: -60 } }] },
    ],
    [
      'la figura atraviesa el suelo',
      { rig: undefined, keyframes: [{ at: 0, joints: { pelvisY: 300 } }] },
    ],
    [
      'la figura se sale del escenario',
      { rig: undefined, keyframes: [{ at: 0, joints: { pelvisX: 5 } }] },
    ],
    ['no destaca ninguna articulación', { highlightJoints: [] }],
    [
      'las articulaciones destacadas no son las del ejercicio',
      { highlightJoints: ['wrists'] },
    ],
  ])('rechaza: %s', (issue, change) => {
    expect(clipIssues({ ...squat, ...change }, ['hip-adductors'])).toContain(
      issue,
    )
  })
})
