import type { MeshPart } from '../../src/components/mascot3d/mesh-format'
import { BONE } from '../../src/domain/mascot/skeleton'
import {
  blend,
  cone,
  ellipsoid,
  mesh,
  mirror,
  type Paint,
  type RawMesh,
  type Sdf,
  type V3,
} from './sdf'

/**
 * Formas y colores de Floki. Mira a +Z, su izquierda es +X y las unidades son
 * las del escenario 2D. Cada pieza tiene el origen en su articulación.
 */
const rgb = (hex: string): V3 => {
  const channel = (at: number) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return [channel(1), channel(3), channel(5)]
}
const SNOW = rgb('#fffaf0')
const FUR = rgb('#949bab')
const DARK = rgb('#474c5e')
const MASK = rgb('#646b7e')
const EAR = rgb('#f0aaa6')
const INK = '#25282d'

const mix = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Zigzag de -1 a 1: los bordes del pelaje van a mechones. */
const zig = (t: number) => Math.abs((((t % 2) + 2) % 2) - 1) * 2 - 1
const plain: Paint = () => SNOW

// ---------- Tronco ----------
const torso: Sdf = blend(
  22,
  ellipsoid([0, 1, -1], [30, 24, 25]),
  ellipsoid([0, 30, 1], [26, 36, 23]),
  ellipsoid([0, 66, 0], [33, 31, 26]),
  cone([0, 76, 1], [0, 108, 2], 26, 22),
)
/**
 * Gola: pieza aparte, separada del pecho para que el contorno dibuje cada
 * mechón. En coordenadas del pecho (que empieza en y = 48).
 */
const ruffSdf: Sdf = blend(
  3,
  ellipsoid([0, 47, 2], [31, 15, 28]),
  ...Array.from({ length: 11 }, (_, i) => {
    const a = ((i - 5) / 11) * Math.PI * 2
    const front = Math.max(0, Math.cos(a))
    const drop = (i % 2 ? 24 : 31) + front * 8
    return cone(
      [Math.sin(a) * 23, 46, Math.cos(a) * 20 + 2],
      [Math.sin(a) * 38, 46 - drop, Math.cos(a) * 34 + 3 + front * 2],
      11,
      0.4,
    )
  }),
)
const torsoPaint: Paint = (x, y, z) => {
  const back = (Math.atan2(Math.abs(x), -z) * 180) / Math.PI
  const tuft = zig(y / 8) * 9
  if (y > 60) {
    // Hombros: franja clara y, encima, el manto oscuro.
    const cape =
      step(64, 65, y - Math.abs(x) * 0.25) *
      (1 - step(84, 85, y + zig(back / 16) * 4))
    return mix(SNOW, DARK, cape * (1 - step(64, 66, back + tuft)))
  }
  const top = 1 - step(56, 57, y - Math.abs(x) * 0.1 + zig(back / 14) * 2)
  const grey = mix(SNOW, FUR, top * (1 - step(82, 84, back + tuft)))
  return mix(grey, DARK, top * (1 - step(46, 48, back + tuft)))
}

// ---------- Cabeza ----------
export const headSdf: Sdf = blend(
  5,
  blend(
    9,
    ellipsoid([0, 41, 0], [41, 35, 36]),
    mirror(ellipsoid([22, 25, 6], [20, 17, 20])),
    cone([0, 26, 22], [0, 27, 45], 17, 9.5),
    cone([0, 17, 18], [0, 18.5, 38], 12, 7),
  ),
  // Mejillas a mechones.
  mirror(cone([29, 30, -2], [57, 21, -9], 11, 0.3)),
  mirror(cone([27, 20, -1], [48, 4, -8], 10, 0.3)),
  mirror(cone([18, 14, 0], [31, -7, -4], 9, 0.3)),
)
const headPaint: Paint = (x, y, z) => {
  const ax = Math.abs(x)
  const jag = zig(ax / 6) * 2.4
  const lower = z < -8 ? 40 + step(-8, -30, z) * 12 : 30 + (ax < 14 ? 4 : 0)
  const stripe =
    y < 57 ? 3.4 + Math.max(0, 57 - y) * 0.24 : 3.4 + (y - 57) * 0.06
  let cap =
    step(lower - 0.6, lower + 0.6, y + jag) *
    step(stripe - 0.5, stripe + 0.5, ax)
  // El hocico queda crema.
  cap *= 1 - step(31, 32.5, z) * (1 - step(12, 13.5, ax))
  let color = mix(SNOW, FUR, cap)
  // Banda oscura del ojo a la oreja.
  const s = (24 - z) / 38
  const band =
    (1 - step(5.5, 6.5, Math.abs(y - (42 + s * 17)) + zig(z / 6) * 0.8)) *
    step(21, 22.5, ax) *
    step(-20, -17, z)
  color = mix(color, MASK, band)
  const spot = Math.hypot((ax - 13) / 6, (y - 61 + (ax - 13) * 0.3) / 3.4)
  return z > 0 ? mix(color, SNOW, 1 - step(0.92, 1.05, spot)) : color
}

const flat =
  (f: Sdf, k: number): Sdf =>
  (x, y, z) =>
    f(x, y, z * k) / k
const earOuter = flat(cone([0, -4, 0], [0, 36, 0], 17, 1.6), 2)
const earHollow = flat(cone([0, -6, 10], [0, 29, 10], 11, 0.5), 1.5)
const earSdf: Sdf = (x, y, z) =>
  Math.max(earOuter(x, y, z), -earHollow(x, y, z))
const earPaint: Paint = (x, y, z) => {
  const edge = Math.abs(x) / Math.max(1, 17 - ((y + 4) / 40) * 15.4)
  const rim = mix(SNOW, DARK, Math.max(step(0.72, 0.8, edge), step(27, 28, y)))
  if (z < 0) return rim
  return mix(rim, EAR, (1 - step(0.6, 0.7, edge)) * (1 - step(25, 26.5, y)))
}

// ---------- Cola: plumero enroscado sobre el lomo ----------
const TAIL: readonly (readonly [...V3, number])[] = [
  [0, 0, 4, 8],
  [0, -9, -14, 10],
  [1, -13, -33, 13],
  [3, -5, -52, 15],
  [5, 12, -60, 16],
  [6, 29, -53, 14.5],
  [6, 37, -37, 11],
  [5, 34, -24, 6],
]
const tailSdf: Sdf = (() => {
  const parts = TAIL.slice(1).map((b, i) => {
    const a = TAIL[i]!
    return cone([a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], b[3])
  })
  // Mechones hacia fuera, peinados hacia la punta.
  const tufts = TAIL.slice(2, 7).map((p) => {
    const dy = p[1] - 12
    const dz = p[2] + 36
    const l = Math.hypot(dy, dz) || 1
    const out = p[3] + 13
    return cone(
      [p[0], p[1], p[2]],
      [
        p[0] * 1.2,
        p[1] + (dy / l) * out - (dz / l) * 12,
        p[2] + (dz / l) * out + (dy / l) * 12,
      ],
      p[3] * 0.85,
      0.4,
    )
  })
  return blend(4, blend(8, ...parts), ...tufts)
})()
const tailPaint: Paint = (x, y, z) =>
  mix(DARK, SNOW, step(23, 24, -z + y * 0.15 + zig(x / 7) * 4))

// ---------- Patas ----------
/** Pata que se estrecha; `tuft` añade mechones por detrás. */
const limb = (from: number, to: number, length: number, tuft = false) => {
  const base = cone([0, 0, 0], [0, -length, 0], from, to)
  const shape = tuft
    ? blend(
        3,
        base,
        cone([0, -4, -3], [0, -21, -from - 8], from * 0.72, 0.4),
        cone([0, -17, -2], [0, -35, -from - 4], from * 0.6, 0.4),
      )
    : base
  const r = from + 3
  return mesh(
    shape,
    [-r, -length - to - 3, -r - (tuft ? 9 : 0)],
    [r, r, r],
    tuft ? 1.5 : 2.2,
    plain,
  )
}
const pawSdf = ellipsoid([0, -5, 0], [10, 9, 8])
/** Dedos de la mano, con el origen donde se doblan (y = -8 de la mano). */
const fingersSdf = blend(
  2.2,
  ...[-6.4, 0, 6.4].map((x) => cone([x, -1, 1], [x * 1.1, -6, 1.5], 4.4, 4)),
)
const footBase = blend(
  8,
  ellipsoid([0, -5, -1], [9.5, 9.5, 9.5]),
  ellipsoid([0, -7, 9], [12, 8.5, 13]),
)
const footSdf: Sdf = (x, y, z) => Math.max(footBase(x, y, z), -13 - y)
/** Un dedo del pie, con el origen donde se dobla. */
const toeBase = cone([0, 0, 0], [0, -0.2, 9], 5, 4.7)
const toeSdf: Sdf = (x, y, z) => Math.max(toeBase(x, y, z), -5 - y)

/** Almohadillas: solo en la palma, que mira a -Z. */
const PAD = rgb('#5a5563')
const padAt =
  (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) =>
    1 - step(0.92, 1.08, Math.hypot((x - cx) / rx, (y - cy) / ry))
const palmPad = padAt(0, -5, 6, 4.4)
const pawPaint: Paint = (x, y, z) =>
  mix(SNOW, PAD, palmPad(x, y) * step(-2, -3, z))
const fingerPads = [-6.8, 0, 6.8].map((x) => padAt(x, -4.4, 2.5, 3))

/** Rayas entre los dedos. */
const DIGIT = rgb(INK)
const fingersPaint: Paint = (x, y, z) =>
  mix(
    mix(
      SNOW,
      PAD,
      Math.max(...fingerPads.map((pad) => pad(x, y))) * step(-1, -2, z),
    ),
    DIGIT,
    (1 - step(0.4, 0.9, Math.abs(Math.abs(x) - 3.4))) * step(-3, -4, y),
  )
export const SHAPES: Record<MeshPart, () => RawMesh> = {
  torso: () => mesh(torso, [-42, -32, -36], [42, 134, 40], 1.7, torsoPaint),
  ruff: () => mesh(ruffSdf, [-46, -2, -42], [46, 66, 48], 1.6, plain),
  head: () => mesh(headSdf, [-62, -12, -42], [62, 82, 62], 1.3, headPaint),
  ear: () => mesh(earSdf, [-21, -15, -13], [21, 41, 13], 0.8, earPaint),
  tail: () => mesh(tailSdf, [-24, -44, -98], [36, 74, 18], 1.9, tailPaint),
  thigh: () => limb(18.5, 12.5, BONE.thigh),
  shin: () => limb(12.5, 9, BONE.shin, true),
  upperArm: () => limb(13.5, 10.5, BONE.upperArm),
  forearm: () => limb(10.5, 8.5, BONE.forearm, true),
  paw: () => mesh(pawSdf, [-13, -17, -11], [13, 7, 11], 0.8, pawPaint),
  fingers: () =>
    mesh(fingersSdf, [-14, -13, -6], [14, 6, 8], 0.8, fingersPaint),
  foot: () => mesh(footSdf, [-15, -16, -14], [15, 8, 25], 1, plain),
  toe: () => mesh(toeSdf, [-8, -8, -8], [8, 7, 16], 0.8, plain),
}
