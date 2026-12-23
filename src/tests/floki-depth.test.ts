import { describe, expect, it } from 'vitest'
import { exerciseClips } from '@/content/animations'
import { sampleDepth, type Depth, type Stance } from '@/domain/mascot/depth'
import { sampleClip } from '@/domain/mascot/interpolate'
import { rotate } from '@/domain/mascot/pose3d'
import { GROUND_Y, solveSkeleton } from '@/domain/mascot/skeleton'

const find = (id: string) => exerciseClips.find((clip) => clip.id === id)!
const march = find('glute-bridge-march')
const ninety = find('hip-90-90-switch')
const squat = find('assisted-deep-squat-hold')

describe('del clip a la postura 3D', () => {
  it('sin parte 3D no hay postura', () => {
    expect(sampleDepth({ ...march, depth: undefined }, 0)).toBeUndefined()
  })

  it.each([0, 0.2, 0.45, 0.8])(
    'el perfil conserva alturas y avance (%s)',
    (at) => {
      const { bones } = solveSkeleton(sampleClip(march, at).joints, 'side')
      const { pose } = sampleDepth(march, at)!
      expect(pose.pelvis[1]).toBeCloseTo(GROUND_Y - bones.pelvis.y)
      expect(pose.legs.R.target[2]).toBeCloseTo(bones.footR.x - 200)
      expect(pose.legs.R.target[0]).toBe(-17)
      expect(pose.legs.L.target[0]).toBe(17)
    },
  )

  it('el perfil conserva la expresión del dibujo', () => {
    expect(sampleDepth(march, 0.1)!.expression).toBe(
      sampleClip(march, 0.1).expression,
    )
  })

  it('la sentadilla abre las rodillas y las puntas de los pies', () => {
    const { pose } = sampleDepth(squat, 0)!
    expect(pose.legs.L.bend[0]).toBeGreaterThan(0)
    expect(pose.legs.R.bend[0]).toBeLessThan(0)
    // Girado hacia fuera: el eje vertical del cuaternión cambia de signo.
    expect(pose.legs.L.end![1]).toBeGreaterThan(0)
    expect(pose.legs.R.end![1]).toBeLessThan(0)
  })

  it('en el 90/90 los pies no se mueven y las rodillas cambian de lado', () => {
    for (const at of [0.1, 0.3, 0.5, 0.8]) {
      const [x, , z] = sampleDepth(ninety, at)!.pose.legs.L.target
      expect([x, z]).toEqual([55, 40])
    }
    expect(sampleDepth(ninety, 0.05)!.pose.legs.L.bend[0]).toBeGreaterThan(0.9)
    expect(sampleDepth(ninety, 0.31)!.pose.legs.L.bend[1]).toBeGreaterThan(0.9)
    expect(sampleDepth(ninety, 0.55)!.pose.legs.L.bend[0]).toBeLessThan(-0.9)
  })

  it('el ciclo cierra sin salto', () => {
    expect(sampleDepth(ninety, 1)!.pose.pelvis).toEqual(
      sampleDepth(ninety, 0)!.pose.pelvis,
    )
    const before = sampleDepth(ninety, 0.999)!.pose
    const after = sampleDepth(ninety, 0.001)!.pose
    before.arms.L.target.forEach((value, axis) =>
      expect(value).toBeCloseTo(after.arms.L.target[axis]!, 0),
    )
  })

  it('una palma en el suelo gira por el camino corto', () => {
    const own = ninety.depth as Extract<Depth, { kind: 'own' }>
    const palms = (at: number, yaw: number): Stance => {
      const base = own.stances[0]!
      const hand = { ...base.arms.L, end: 'palm' as const, yaw }
      return { ...base, at, arms: { L: hand, R: hand } }
    }
    // De 170° a -170° hay 20°, no 340°.
    const clip = {
      ...ninety,
      depth: { ...own, stances: [palms(0, 170), palms(0.5, -170)] },
    }
    const fingers = (at: number) =>
      rotate([0, -1, 0], sampleDepth(clip, at)!.pose.arms.L.end!)
    expect(fingers(0.25)[2]).toBeCloseTo(-1)
    expect(fingers(0)[1]).toBeCloseTo(0)
  })
})
