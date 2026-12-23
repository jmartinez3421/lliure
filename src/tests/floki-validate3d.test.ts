import { describe, expect, it } from 'vitest'
import { exercises } from '@/content'
import { exerciseClips } from '@/content/animations'
import { validateAnimations } from '@/content/animations/validate'
import { sampleDepth, type Depth, type Stance } from '@/domain/mascot/depth'
import { around } from '@/domain/mascot/pose3d'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { depthIssues, lowestPoint } from '@/domain/mascot/validate3d'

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
