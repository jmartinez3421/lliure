import type { Camera3d, Depth, Stance } from '../../domain/mascot/depth'

/** Una postura de partida; cada ejercicio cambia solo lo suyo. */
const base =
  (stance: Stance) =>
  (change: Partial<Stance> = {}): Stance => ({ ...stance, ...change })

/** De pie, con los brazos sueltos. */
export const uprightStance = base({
  at: 0,
  pelvis: [0, 129, 0],
  turn: [0, 0, 0],
  tail: 8,
  arms: {
    L: { to: [38, 124, 10], bend: [0.4, 0, -1] },
    R: { to: [-38, 124, 10], bend: [-0.4, 0, -1] },
  },
  legs: {
    L: { to: [17, 13, 2], bend: [0.1, 0, 1], end: 'flat', yaw: 10 },
    R: { to: [-17, 13, 2], bend: [-0.1, 0, 1], end: 'flat', yaw: -10 },
  },
})

/** Sentado en la silla de `scene` (asiento a 54), manos en los muslos. */
export const chairStance = base({
  at: 0,
  pelvis: [0, 78, 0],
  turn: [0, 0, 0],
  tail: 10,
  arms: {
    L: { to: [20, 92, 44], bend: [1, -0.3, -0.7] },
    R: { to: [-20, 92, 44], bend: [-1, -0.3, -0.7] },
  },
  legs: {
    L: { to: [18, 13, 56], bend: [0.1, 1, 0.8], end: 'flat', yaw: 8 },
    R: { to: [-18, 13, 56], bend: [-0.1, 1, 0.8], end: 'flat', yaw: -8 },
  },
})

/** Rodilla derecha en el suelo y pie izquierdo delante. */
export const halfKneelingStance = base({
  at: 0,
  pelvis: [0, 77, 0],
  turn: [0, 0, 0],
  tail: 8,
  arms: {
    L: { to: [38, 74, 10], bend: [0.4, 0, -1] },
    R: { to: [-38, 74, 10], bend: [-0.4, 0, -1] },
  },
  legs: {
    L: { to: [17, 13, 55], bend: [0, 1, 0.8], end: 'flat', yaw: 4 },
    R: {
      to: [-16, 11, -52],
      bend: [0, -0.4, 1],
      end: 'flat',
      yaw: 0,
      pitch: 152,
    },
  },
})

/** Tumbado sobre su derecha, de cara a la cámara y con la cabeza a la izquierda. */
export const sideLyingStance = base({
  at: 0,
  pelvis: [28, 40, -14],
  turn: [0, 0, 90],
  neck: [0, 0, -14],
  head: [0, 0, -4],
  tail: 20,
  arms: {
    L: { to: [-48, 40, 62], bend: [0.6, 0.6, 0] },
    R: { to: [-48, 10, 62], bend: [0.6, 0, 0.3] },
  },
  legs: {
    L: { to: [84, 38, 40], bend: [-0.6, 0, 1] },
    R: { to: [84, 12, 40], bend: [-0.6, 0, 1] },
  },
})

/**
 * 90/90 con las rodillas caídas a su izquierda, los pies plantados y sin manos,
 * como piden las instrucciones.
 */
export const ninetyStance = base({
  at: 0,
  pelvis: [0, 25, -14],
  turn: [3, 62, 0],
  spine: [2, -6, 0],
  chest: [0, -8, 0],
  neck: [0, -12, 0],
  head: [2, -16, 0],
  tail: 18,
  arms: {
    L: { to: [42, 86, -4], bend: [0.28, -0.8, -0.53] },
    R: { to: [30, 86, 17], bend: [-0.28, -0.8, 0.53] },
  },
  legs: {
    L: { to: [55, 11, 40], bend: [1, -0.03, 0] },
    R: { to: [-55, 11, 40], bend: [1, 0.08, 0] },
  },
  expression: 'focused',
})

/** Movimiento escrito en 3D, con el encuadre de su postura. */
const scene =
  (camera: Camera3d) =>
  (stances: readonly Stance[], change: Partial<Camera3d> = {}): Depth => ({
    kind: 'own',
    camera: { ...camera, ...change },
    stances,
  })
export const inChair = scene({ azimuth: -26, polar: 76, focus: 138, size: 330 })
/** Cabeza y hombros, sentado. */
export const headShot = scene({
  azimuth: -14,
  polar: 80,
  focus: 196,
  size: 235,
})
export const onSide = scene({ azimuth: -6, polar: 52, focus: 42, size: 400 })

/** Cabeza al centro, a un lado, al centro y al otro. */
export const headTurns = (stance: (change: Partial<Stance>) => Stance) => {
  const turned = (at: number, degrees: number) =>
    stance({
      at,
      neck: [0, degrees * 0.36, 0],
      head: [0, degrees * 0.64, 0],
      expression: 'focused',
    })
  return [
    turned(0, 0),
    turned(0.2, -58),
    turned(0.3, -58),
    turned(0.5, 0),
    turned(0.7, 58),
    turned(0.8, 58),
  ]
}
