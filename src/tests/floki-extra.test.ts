import { describe, expect, it } from 'vitest'
import { exerciseClips } from '@/content/animations'
import { sampleDepth, type Extra } from '@/domain/mascot/depth'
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

/** Un ejercicio ya convertido, con otro añadido. */
const withExtra = (extra: Extra) => {
  const clip = exerciseClips.find(({ id }) => id === 'heel-walk')!
  if (clip.depth?.kind !== 'profile') throw new Error('no es de perfil')
  const { pose } = sampleDepth(
    { ...clip, depth: { ...clip.depth, extra: () => extra } },
    0,
  )!
  return { pose, ...solvePose3d(pose) }
}

describe('manos y pies respecto al cuerpo', () => {
  it('una mano puesta en la cabeza la sigue cuando gira', () => {
    const hands = { R: { on: 'head', to: [-20, 20, -8] } } as const
    for (const twist of [0, 40]) {
      const { bones, misses } = withExtra({ hands, chest: [0, twist, 0] })
      const { position, rotation } = bones.head
      const offset = rotate([-20, 20, -8], rotation)
      for (const axis of [0, 1, 2] as const) {
        expect(bones.pawR.position[axis]).toBeCloseTo(
          position[axis] + offset[axis],
          0,
        )
      }
      expect(misses.armR).toBeLessThan(1)
    }
  })
  it('la pelvis gira sobre su eje', () => {
    const { bones } = withExtra({ pelvis: [0, 90, 0] })
    expect(rotate([0, 0, 1], bones.pelvis.rotation)[0]).toBeGreaterThan(0.95)
  })
})

describe('cadera y rodilla', () => {
  it('el hip airplane abre y cierra la cadera con el pie quieto', () => {
    const tilt = steps.map((step) => {
      const { bones } = at('hip-airplane', step)
      return bones.thighL.position[1] - bones.thighR.position[1]
    })
    expect(Math.max(...tilt)).toBeGreaterThan(10)
    expect(Math.min(...tilt)).toBeLessThan(-5)
    const foot = steps.map(
      (step) => at('hip-airplane', step).bones.footR.position,
    )
    for (const axis of [0, 1, 2] as const) {
      const values = foot.map((point) => point[axis])
      expect(Math.max(...values) - Math.min(...values)).toBeLessThan(1)
    }
  })

  it.each([
    'step-down-slow',
    'deceleration-step-down',
    'split-squat-isometric',
    'spanish-squat-isometric',
    'adductor-sumo-stretch',
    'deep-squat-pry',
  ])('%s: la rodilla que trabaja no cae hacia dentro', (id) => {
    for (const step of steps) {
      const { thighR, shinR, footR } = at(id, step).bones
      // Donde estaría la rodilla en línea recta de la cadera al tobillo.
      const share =
        (shinR.position[1] - footR.position[1]) /
        (thighR.position[1] - footR.position[1])
      const line =
        footR.position[0] + (thighR.position[0] - footR.position[0]) * share
      expect(shinR.position[0]).toBeLessThan(line + 2)
    }
  })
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
