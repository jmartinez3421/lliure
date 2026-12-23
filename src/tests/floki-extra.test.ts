import { describe, expect, it } from 'vitest'
import { exerciseClips } from '@/content/animations'
import { sampleDepth } from '@/domain/mascot/depth'
import { eyeOf, inFrame } from '@/domain/mascot/framing'
import { rotate, solvePose3d } from '@/domain/mascot/pose3d'

const at = (id: string, progress: number) => {
  const clip = exerciseClips.find((item) => item.id === id)!
  const { pose } = sampleDepth(clip, progress)!
  return { pose, ...solvePose3d(pose) }
}
const steps = Array.from({ length: 24 }, (_, i) => i / 24)

describe('lo que el perfil no puede contar', () => {
  it('los círculos de tobillo dan la vuelta entera sin mover la rodilla', () => {
    const tips = steps.map((step) => {
      const { bones } = at('ankle-circle', step)
      return rotate([0, 0, 20], bones.footR.rotation)
    })
    const range = (axis: 0 | 1) =>
      Math.max(...tips.map((tip) => tip[axis])) -
      Math.min(...tips.map((tip) => tip[axis]))
    expect(range(0)).toBeGreaterThan(8)
    expect(range(1)).toBeGreaterThan(12)
    const knees = steps.map(
      (step) => at('ankle-circle', step).bones.shinR.position,
    )
    for (const axis of [0, 1, 2] as const) {
      const values = knees.map((knee) => knee[axis])
      expect(Math.max(...values) - Math.min(...values)).toBeLessThan(5)
    }
  })

  it('el toe yoga levanta primero solo el gordo y luego los demás', () => {
    const early = at('toe-yoga', 0.35).pose
    expect(early.bigToes!.R).toBeGreaterThan(35)
    expect(early.toes!.R).toBeLessThan(5)
    const late = at('toe-yoga', 0.8).pose
    expect(late.bigToes!.R).toBeLessThan(5)
    expect(late.toes!.R).toBeGreaterThan(25)
  })

  it.each(['single-leg-balance-reach', 'single-leg-balance-y-reach'])(
    '%s: la pierna libre también sale hacia el lado',
    (id) => {
      const lateral = steps.map((step) => at(id, step).bones.footL.position[0])
      expect(Math.max(...lateral)).toBeGreaterThan(45)
      expect(Math.min(...lateral)).toBeLessThan(25)
    },
  )

  it.each(['knee-to-wall', 'ankle-knee-to-wall', 'ankle-dorsiflexion-rock'])(
    '%s: el pie no gira hacia fuera y la rodilla va en su línea',
    (id) => {
      for (const step of steps) {
        const { bones } = at(id, step)
        const toe = rotate([0, 0, 1], bones.footR.rotation)
        expect(Math.abs(toe[0])).toBeLessThan(0.08)
        const drift = bones.shinR.position[0] - bones.footR.position[0]
        expect(Math.abs(drift)).toBeLessThan(5)
      }
    },
  )
})

describe('encuadre', () => {
  const camera = { azimuth: 0, polar: 90, focus: 100, size: 200 }
  it('mira desde donde se le dice', () => {
    const { eye, target } = eyeOf(camera)
    expect(target).toEqual([0, 100, 0])
    expect(eye[1]).toBeCloseTo(100)
    expect(eye[2]).toBeGreaterThan(300)
  })
  it('sabe qué se ve y qué queda fuera', () => {
    expect(inFrame([0, 100, 0], camera)).toBe(true)
    expect(inFrame([90, 180, 0], camera)).toBe(true)
    expect(inFrame([130, 100, 0], camera)).toBe(false)
    expect(inFrame([0, 230, 0], camera)).toBe(false)
  })
})
