import type { Camera3d } from './depth'
import { subtract, unit, type Vec3 } from './pose3d'

/** Apertura vertical de la cámara, en grados. El encuadre es cuadrado. */
export const FIELD = 26
const RADIANS = Math.PI / 180
const SPREAD = Math.tan((FIELD / 2) * RADIANS)
/** Aire alrededor de lo que se quiere ver. */
const MARGIN = 1.06

/** Dónde se pone la cámara y a qué mira. */
export function eyeOf(
  { azimuth, polar, focus, size, ahead = 0 }: Camera3d,
  {
    turned = azimuth,
    room = 0,
  }: {
    /** Ángulo actual, si se ha girado. */
    readonly turned?: number
    /** Sitio de más, en unidades: para lo que sobresale de Floki. */
    readonly room?: number
  } = {},
): { readonly eye: Vec3; readonly target: Vec3 } {
  const distance = ((size + room) * MARGIN) / 2 / SPREAD
  const flat = Math.sin(polar * RADIANS) * distance
  const target: Vec3 = [0, focus + room * 0.45, ahead]
  return {
    target,
    eye: [
      Math.sin(turned * RADIANS) * flat,
      target[1] + Math.cos(polar * RADIANS) * distance,
      Math.cos(turned * RADIANS) * flat + ahead,
    ],
  }
}

/** Si un punto se ve al abrir el ejercicio. */
export function inFrame(point: Vec3, camera: Camera3d): boolean {
  const { eye, target } = eyeOf(camera)
  const forward = unit(subtract(target, eye))!
  const right = unit([-forward[2], 0, forward[0]]) ?? [1, 0, 0]
  const up: Vec3 = [
    right[1] * forward[2] - right[2] * forward[1],
    right[2] * forward[0] - right[0] * forward[2],
    right[0] * forward[1] - right[1] * forward[0],
  ]
  const to = subtract(point, eye)
  const along = (axis: Vec3) =>
    to[0] * axis[0] + to[1] * axis[1] + to[2] * axis[2]
  const reach = along(forward) * SPREAD
  return Math.abs(along(right)) < reach && Math.abs(along(up)) < reach
}
