import type { Stance } from '../../domain/mascot/depth'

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
  pelvis: [10, 40, -14],
  turn: [0, 0, 90],
  neck: [0, 0, -14],
  head: [0, 0, -4],
  tail: 20,
  arms: {
    L: { to: [-66, 40, 62], bend: [0.6, 0.6, 0] },
    R: { to: [-66, 10, 62], bend: [0.6, 0, 0.3] },
  },
  legs: {
    L: { to: [66, 38, 40], bend: [-0.6, 0, 1] },
    R: { to: [66, 12, 40], bend: [-0.6, 0, 1] },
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
