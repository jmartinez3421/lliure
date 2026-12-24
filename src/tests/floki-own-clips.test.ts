import { describe, expect, it } from 'vitest'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { sampleDepth } from '@/domain/mascot/depth'
import { sampleClip } from '@/domain/mascot/interpolate'
import { solvePose3d } from '@/domain/mascot/pose3d'
import { GROUND_Y, solveSkeleton } from '@/domain/mascot/skeleton'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { depthIssues, lowestPoint } from '@/domain/mascot/validate3d'

const find = (id: string) => WOLF_CLIPS.find((clip) => clip.id === id)!
const at = (clip: WolfAnimationClip, progress: number) => {
  const { pose } = sampleDepth(clip, progress)!
  return { pose, ...solvePose3d(pose) }
}
const steps = Array.from({ length: 21 }, (_, i) => i / 20)

describe('las animaciones propias de Floki en 3D', () => {
  it.each(WOLF_CLIPS.map((clip) => [clip.id, clip] as const))(
    '%s es posible en todo el ciclo',
    (_, clip) => {
      expect(clip.depth).toBeDefined()
      expect(depthIssues(clip)).toEqual([])
    },
  )

  it('de frente conserva dónde caen manos y pies en el dibujo', () => {
    const idle = find('floki-idle-rebel')
    for (const progress of [0, 0.4, 0.75]) {
      const { bones } = solveSkeleton(
        sampleClip(idle, progress).joints,
        'front',
      )
      const { pose } = at(idle, progress)
      for (const side of ['L', 'R'] as const) {
        const paw = bones[`paw${side}`]
        expect(pose.arms[side].target[0]).toBeCloseTo(paw.x - 200)
        expect(pose.arms[side].target[1]).toBeCloseTo(GROUND_Y - paw.y)
        const foot = bones[`foot${side}`]
        expect(pose.legs[side].target[0]).toBeCloseTo(foot.x - 200)
      }
    }
  })

  it('de frente ladea la cabeza hacia el mismo lado que el dibujo', () => {
    const tired = find('floki-idle-tired')
    // Inclinada hacia la derecha de la imagen, que es +X.
    const { bones } = at(tired, 0.8)
    const [x, y, z, w] = bones.head.rotation
    const upX = 2 * (x * y - z * w)
    expect(upX).toBeGreaterThan(0.1)
  })

  it('conserva las orejas: caídas de cansancio, tiesas al aullar', () => {
    expect(at(find('floki-idle-tired'), 0).pose.ears).toEqual([42, 42])
    expect(at(find('floki-celebrate-howl'), 0.5).pose.ears![0]).toBeLessThan(
      -20,
    )
  })

  it('al aullar despega del suelo y vuelve a caer', () => {
    const howl = find('floki-celebrate-howl')
    const heights = steps.map((step) => lowestPoint(at(howl, step).pose))
    expect(Math.max(...heights)).toBeGreaterThan(15)
    expect(Math.min(...heights)).toBeLessThan(2)
  })

  it('al aullar se le ve la cara: ni brazos delante ni la cabeza vuelta', () => {
    const howl = find('floki-celebrate-howl')
    for (const step of [0.18, 0.36, 0.5, 0.6, 0.8]) {
      const { bones } = at(howl, step)
      const [x, y, z, w] = bones.head.rotation
      // Hacia dónde mira: en 0 de frente, en 1 al techo.
      expect(2 * (w * -x + y * z)).toBeLessThan(0.65)
      for (const side of ['L', 'R'] as const) {
        const out = Math.abs(bones[`forearm${side}`].position[0])
        expect(out).toBeGreaterThan(45)
      }
    }
  })

  it.each(['floki-meditate-lotus', 'floki-breathe-cycle'])(
    '%s: piernas cruzadas y manos en las rodillas',
    (id) => {
      const { bones } = at(find(id), 0)
      expect(bones.footL.position[0]).toBeLessThan(0)
      expect(bones.footR.position[0]).toBeGreaterThan(0)
      for (const side of ['L', 'R'] as const) {
        const hand = bones[`paw${side}`].position
        const knee = bones[`shin${side}`].position
        expect(
          Math.hypot(...hand.map((value, axis) => value - knee[axis]!)),
        ).toBeLessThan(24)
      }
    },
  )

  it('al respirar, el pecho se llena y los hombros suben', () => {
    const breathe = find('floki-breathe-cycle')
    const [empty, full] = [at(breathe, 0), at(breathe, 1)]
    expect([empty.pose.breath, full.pose.breath]).toEqual([0, 1])
    expect(
      full.bones.upperArmL.position[1] - empty.bones.upperArmL.position[1],
    ).toBeGreaterThan(2)
  })
})
