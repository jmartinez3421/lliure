import { describe, expect, it } from 'vitest'
import { exerciseClips } from '@/content/animations'
import {
  lying,
  onAllFours,
  seated,
  standing,
} from '@/content/animations/depth-presets'
import { sampleDepth, type Depth } from '@/domain/mascot/depth'
import { sampleClip } from '@/domain/mascot/interpolate'
import { mirrorPose3d } from '@/domain/mascot/pose3d'
import { lowestPoint } from '@/domain/mascot/validate3d'

type Profile = Extract<Depth, { kind: 'profile' }>
const yoga = exerciseClips.find(({ id }) => id === 'toe-yoga')!

describe('preajustes de profundidad', () => {
  it('cambian lo que se pide y conservan el resto', () => {
    const plain = standing() as Profile
    const changed = standing({
      toeOut: 20,
      camera: { azimuth: -90 },
      width: { knee: 30 },
    }) as Profile
    expect(changed.toeOut).toBe(20)
    expect(changed.camera).toEqual({ ...plain.camera, azimuth: -90 })
    expect(changed.width).toEqual({ ...plain.width, knee: 30 })
  })

  it('boca arriba levanta el cuello; los demás, no', () => {
    expect((lying() as Profile).neckLift).toBe(4)
    for (const preset of [standing, seated, onAllFours])
      expect((preset() as Profile).neckLift ?? 0).toBe(0)
  })
})

describe('dedos', () => {
  const depth = standing()
  it('la postura lleva los del dibujo y el espejo los cambia de lado', () => {
    for (const at of [0, 0.3, 0.6]) {
      const { joints } = sampleClip(yoga, at)
      const { pose } = sampleDepth({ ...yoga, depth }, at)!
      expect(pose.toes).toEqual({ L: joints.toeL, R: joints.toeR })
      expect(pose.grip).toEqual({ L: joints.gripL, R: joints.gripR })
      expect(mirrorPose3d(pose).toes).toEqual({
        L: joints.toeR,
        R: joints.toeL,
      })
    }
  })

  it('de puntillas, los dedos planos no se hunden', () => {
    const raise = exerciseClips.find(
      ({ id }) => id === 'controlled-calf-raise',
    )!
    const top = sampleDepth({ ...raise, depth }, raise.stillAt ?? 0.5)!.pose
    expect(lowestPoint(top)).toBeGreaterThan(-2)
    // Con los dedos rectos, la punta atravesaría el suelo.
    expect(lowestPoint({ ...top, toes: { L: 0, R: 0 } })).toBeLessThan(
      lowestPoint(top),
    )
  })
})
