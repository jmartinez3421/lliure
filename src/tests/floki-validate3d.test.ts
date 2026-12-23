import { describe, expect, it } from 'vitest'
import { exercises } from '@/content'
import { exerciseClips } from '@/content/animations'
import { validateAnimations } from '@/content/animations/validate'
import { sampleDepth, type Depth, type Stance } from '@/domain/mascot/depth'
import { inFrame } from '@/domain/mascot/framing'
import { add, around, rotate, solvePose3d } from '@/domain/mascot/pose3d'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { depthIssues, lowestPoint } from '@/domain/mascot/validate3d'
import { REVIEW_BATCHES } from '@/features/dev/review-batches'

const ninety = exerciseClips.find((clip) => clip.id === 'hip-90-90-switch')!
const own = ninety.depth as Extract<Depth, { kind: 'own' }>

/** El 90/90 con todas sus posturas cambiadas. */
const altered = (change: (stance: Stance) => Partial<Stance>) =>
  ({
    ...ninety,
    depth: {
      ...own,
      stances: own.stances.map((stance) => ({ ...stance, ...change(stance) })),
    },
  }) satisfies WolfAnimationClip

/** Altura de las orejas sobre el cuello y desde dónde es un primer plano. */
const EARS = 95
const CLOSE_UP = 260

describe('validación del 3D', () => {
  it('un clip sin parte 3D no tiene nada que revisar', () => {
    expect(depthIssues({ ...ninety, depth: undefined })).toEqual([])
  })

  it.each(
    exerciseClips
      .filter((clip) => clip.depth)
      .map((clip) => [clip.id, clip] as const),
  )('%s es posible', (_, clip) => expect(depthIssues(clip)).toEqual([]))

  it('avisa si un pie no llega', () => {
    const issues = depthIssues(
      altered(({ legs }) => ({
        legs: { ...legs, L: { ...legs.L, to: [55, 13, 300] } },
      })),
    )
    expect(issues).toContain('legL no llega a su apoyo')
    expect(issues).not.toContain('legR no llega a su apoyo')
  })

  it('avisa si atraviesa el suelo', () => {
    expect(depthIssues(altered(() => ({ pelvis: [0, 5, -14] })))).toContain(
      'la figura atraviesa el suelo',
    )
  })

  it('avisa si la cola se hunde en el suelo', () => {
    expect(depthIssues(altered(() => ({ tail: -28 })))).toContain(
      'la figura atraviesa el suelo',
    )
  })

  it('la cabeza cuenta con su tamaño en 3D', () => {
    const bridge = exerciseClips.find(({ id }) => id === 'glute-bridge-march')!
    const profile = bridge.depth as Extract<Depth, { kind: 'profile' }>
    const sunk = { ...bridge, depth: { ...profile, neckLift: 0 } }
    expect(lowestPoint(sampleDepth(sunk, 0)!.pose)).toBeLessThan(-4)
    expect(lowestPoint(sampleDepth(bridge, 0)!.pose)).toBeGreaterThan(-4)
  })

  it('las puntas de los pies también cuentan como contacto', () => {
    const { pose } = sampleDepth(ninety, 0.31)!
    const pointing = (degrees: number) =>
      lowestPoint({
        ...pose,
        legs: {
          ...pose.legs,
          L: { ...pose.legs.L, end: around([1, 0, 0], degrees) },
        },
      })
    expect(pointing(60)).toBeLessThan(pointing(0) - 5)
  })

  it('avisa si una rodilla se dobla más de lo posible', () => {
    const issues = depthIssues(
      altered(({ legs }) => ({
        legs: { ...legs, L: { ...legs.L, to: [16, 19, -12] } },
      })),
    )
    expect(issues).toContain('kneeL fuera de límites')
  })

  it('avisa si las posturas están desordenadas o no hay ninguna', () => {
    const stances = [...own.stances].reverse()
    expect(depthIssues({ ...ninety, depth: { ...own, stances } })).toEqual([
      'las posturas deben empezar en 0 y crecer hasta 1',
    ])
    expect(depthIssues({ ...ninety, depth: { ...own, stances: [] } })).toEqual([
      'no tiene posturas',
    ])
  })

  it('avisa si una mano de apoyo se queda en el aire', () => {
    const cat = exerciseClips.find(({ id }) => id === 'cat-cow')!
    const profile = cat.depth as Extract<Depth, { kind: 'profile' }>
    const lifted = {
      ...cat,
      depth: {
        ...profile,
        extra: () => ({ hands: { L: { to: [32, 22, 46] as const } } }),
      },
    }
    expect(depthIssues(lifted)).toContain('armL no apoya la mano')
  })

  it.each([
    ['una mano', 'bench-thoracic-extension', undefined],
    ['una pesa', 'overhead-carry', 'dumbbell'],
  ])('avisa si %s se mete en la cabeza', (_, id, weight) => {
    const clip = exerciseClips.find((item) => item.id === id)!
    const profile = clip.depth as Extract<Depth, { kind: 'profile' }>
    const to = weight ? ([-36, 58, 4] as const) : ([-12, 34, -14] as const)
    const inside = {
      ...clip,
      depth: {
        ...profile,
        extra: () => ({ hands: { R: { on: 'head' as const, to } } }),
      },
    }
    expect(depthIssues(inside)).toContain('armR se mete en la cabeza')
    expect(depthIssues(clip)).toEqual([])
  })

  it('avisa si la cabeza atraviesa una pared', () => {
    const rock = exerciseClips.find(
      ({ id }) => id === 'ankle-dorsiflexion-rock',
    )!
    const profile = rock.depth as Extract<Depth, { kind: 'profile' }>
    const leaning = { ...rock, depth: { ...profile, extra: undefined } }
    expect(depthIssues(leaning)).toContain('la cabeza atraviesa la pared')
    expect(depthIssues(rock)).toEqual([])
  })

  const converted = REVIEW_BATCHES.flatMap(({ ids }) => ids)
  it.each(converted)('%s: en 3D, posible y con su zona a la vista', (id) => {
    const clip = exerciseClips.find((item) => item.id === id)!
    expect(clip.depth).toBeDefined()
    expect(depthIssues(clip)).toEqual([])
    const { camera } = clip.depth!
    for (const at of [0, 0.25, 0.5, 0.75]) {
      const { marks, bones } = solvePose3d(sampleDepth(clip, at)!.pose)
      const seen = clip.highlightJoints.flatMap((joint) =>
        marks[joint].filter((point) => inFrame(point, camera)),
      )
      expect(seen.length).toBeGreaterThan(0)
      // Salvo en un primer plano, Floki se ve entero de entrada.
      if (camera.size < CLOSE_UP) continue
      const { position, rotation } = bones.head
      for (const x of [-22, 22]) {
        const ear = add(position, rotate([x, EARS, 0], rotation))
        expect(inFrame(ear, camera), `oreja en ${at}`).toBe(true)
      }
      for (const id of ['footL', 'footR', 'pawL', 'pawR'] as const) {
        expect(inFrame(bones[id].position, camera), `${id} en ${at}`).toBe(true)
      }
    }
  })

  it('con la pared a la espalda, la cabeza tampoco la cruza', () => {
    const angel = exerciseClips.find(({ id }) => id === 'wall-angel')!
    const front = angel.depth as Extract<Depth, { kind: 'front' }>
    const back = {
      ...angel,
      depth: { ...front, extra: () => ({ shift: [0, 0, -16] as const }) },
    }
    expect(depthIssues(back)).toContain('la cabeza atraviesa la pared')
  })

  it('un ejercicio sin parte 3D hace fallar la validación', () => {
    const flat = { ...ninety, depth: undefined }
    const issues = validateAnimations(
      exercises,
      exerciseClips.map((clip) => (clip === ninety ? flat : clip)),
    )
    expect(issues.map(({ code, ref }) => `${code}:${ref}`)).toEqual([
      'missing-depth:exercise:hip-90-90-switch',
    ])
  })

  it('un 3D imposible hace fallar la validación del contenido', () => {
    const broken = altered(() => ({ pelvis: [0, 5, -14] }))
    const issues = validateAnimations(
      exercises,
      exerciseClips.map((clip) => (clip === ninety ? broken : clip)),
    )
    expect(issues.map(({ code, ref }) => `${code}:${ref}`)).toContain(
      'invalid-animation:exercise:hip-90-90-switch',
    )
  })
})
