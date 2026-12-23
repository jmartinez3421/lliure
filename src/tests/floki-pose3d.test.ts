import { describe, expect, it } from 'vitest'
import {
  mirrorPose3d,
  solvePose3d,
  type Pose3d,
  type Vec3,
} from '@/domain/mascot/pose3d'

const straight: readonly [number, number, number] = [0, 0, 0]
const standing: Pose3d = {
  pelvis: [0, 131, 0],
  turn: [0, 0, 0, 1],
  spine: straight,
  chest: straight,
  neck: straight,
  head: straight,
  tail: 0,
  breath: 0,
  arms: {
    L: { target: [32, 125, 0], bend: [0, 0, -1] },
    R: { target: [-32, 125, 0], bend: [0, 0, -1] },
  },
  legs: {
    L: { target: [14, 13, 0], bend: [0, 0, 1] },
    R: { target: [-14, 13, 0], bend: [0, 0, 1] },
  },
}
const withLeg = (target: Vec3, bend: Vec3 = [0, 0, 1]): Pose3d => ({
  ...standing,
  legs: { ...standing.legs, L: { target, bend } },
})
const oneLegUp: Pose3d = {
  ...withLeg([20, 60, 40]),
  turn: [0.1, 0.2, 0.05, Math.sqrt(1 - 0.0525)],
  chest: [5, 12, -3],
}
const distance = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

describe('postura 3D', () => {
  it('llega a los apoyos', () => {
    const { bones, misses } = solvePose3d(standing)
    expect(distance(bones.footL.position, [14, 13, 0])).toBeLessThan(0.5)
    expect(distance(bones.pawR.position, [-32, 125, 0])).toBeLessThan(0.5)
    expect(Math.max(...Object.values(misses))).toBeLessThan(0.5)
  })

  it('dice cuánto le falta si no alcanza', () => {
    const { misses } = solvePose3d(withLeg([14, 13, 200]))
    expect(misses.legL).toBeGreaterThan(50)
    expect(misses.legR).toBeLessThan(0.5)
  })

  it('la rodilla dobla hacia donde se le pide', () => {
    const low = (bend: Vec3): Pose3d => ({
      ...withLeg([14, 13, 0], bend),
      pelvis: [0, 80, 0],
    })
    expect(solvePose3d(low([0, 0, 1])).bones.shinL.position[2]).toBeGreaterThan(
      20,
    )
    expect(solvePose3d(low([1, 0, 0])).bones.shinL.position[0]).toBeGreaterThan(
      34,
    )
  })

  it('los huesos no se estiran', () => {
    const { bones } = solvePose3d(oneLegUp)
    expect(distance(bones.thighL.position, bones.shinL.position)).toBeCloseTo(
      58,
    )
    expect(distance(bones.shinL.position, bones.footL.position)).toBeCloseTo(54)
  })

  it('doblar el tronco adelanta la cabeza', () => {
    const { bones } = solvePose3d({ ...standing, spine: [40, 0, 0] })
    expect(bones.head.position[2]).toBeGreaterThan(50)
  })

  it('sin giro propio, el pie de una pierna vertical queda plano', () => {
    const [x, , z] = solvePose3d(standing).bones.footL.rotation
    expect(x).toBeCloseTo(0)
    expect(z).toBeCloseTo(0)
  })

  it('un miembro recto hacia su doblez no da valores imposibles', () => {
    const { bones } = solvePose3d(withLeg([14, 13, 0], [0, -1, 0]))
    expect(bones.shinL.position.every(Number.isFinite)).toBe(true)
  })

  it('el espejo cambia los lados y repetido no cambia nada', () => {
    const mirrored = mirrorPose3d(oneLegUp)
    expect(mirrored.legs.R.target).toEqual([-20, 60, 40])
    expect(mirrorPose3d(mirrored)).toEqual(oneLegUp)
  })

  it('el espejo se resuelve como la imagen reflejada', () => {
    const { bones } = solvePose3d(oneLegUp)
    const other = solvePose3d(mirrorPose3d(oneLegUp)).bones
    const [x, y, z] = bones.head.position
    expect(distance(other.head.position, [-x, y, z])).toBeLessThan(0.001)
    const [kx, ky, kz] = bones.shinL.position
    expect(distance(other.shinR.position, [-kx, ky, kz])).toBeLessThan(0.001)
  })
})
