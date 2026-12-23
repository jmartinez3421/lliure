// PRUEBA DESECHABLE: volúmenes suaves convertidos en malla.
import { BufferAttribute, BufferGeometry } from 'three'

export type V3 = readonly [number, number, number]
export type Sdf = (x: number, y: number, z: number) => number
export type Paint = (x: number, y: number, z: number, n: V3) => V3

export const ellipsoid =
  (c: V3, r: V3): Sdf =>
  (x, y, z) => {
    const px = x - c[0]
    const py = y - c[1]
    const pz = z - c[2]
    const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2])
    const k1 = Math.hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2)
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1
  }

/** Cápsula que se estrecha de un radio a otro. */
export const cone = (a: V3, b: V3, ra: number, rb: number): Sdf => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
  const len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2
  return (x, y, z) => {
    const px = x - a[0]
    const py = y - a[1]
    const pz = z - a[2]
    const t = Math.min(
      1,
      Math.max(0, (px * d[0] + py * d[1] + pz * d[2]) / len),
    )
    return (
      Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) -
      (ra + (rb - ra) * t)
    )
  }
}

/** Unión con transición suave de radio `k`. */
export const blend =
  (k: number, ...parts: Sdf[]): Sdf =>
  (x, y, z) => {
    let d = parts[0]!(x, y, z)
    for (let i = 1; i < parts.length; i += 1) {
      const e = parts[i]!(x, y, z)
      const h = Math.max(k - Math.abs(d - e), 0) / k
      d = Math.min(d, e) - (h * h * k) / 4
    }
    return d
  }

export const mirror =
  (part: Sdf): Sdf =>
  (x, y, z) =>
    part(Math.abs(x), y, z)

const E = 0.35
function gradient(f: Sdf, x: number, y: number, z: number): V3 {
  const nx = f(x + E, y, z) - f(x - E, y, z)
  const ny = f(x, y + E, z) - f(x, y - E, z)
  const nz = f(x, y, z + E) - f(x, y, z - E)
  const l = Math.hypot(nx, ny, nz) || 1
  return [nx / l, ny / l, nz / l]
}

/** Surface nets: una malla limpia a partir del volumen. */
export function mesh(
  f: Sdf,
  min: V3,
  max: V3,
  step: number,
  paint: Paint,
): BufferGeometry {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i]! - min[i]!) / step) + 1)
  const [nx, ny, nz] = n as [number, number, number]
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const values = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k += 1)
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1)
        values[at(i, j, k)] = f(
          min[0] + i * step,
          min[1] + j * step,
          min[2] + k * step,
        )

  const cell = new Int32Array(values.length).fill(-1)
  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
    (c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1] as const,
  )
  const edges = corners.flatMap((_, a) =>
    [1, 2, 4].filter((bit) => !(a & bit)).map((bit) => [a, a | bit] as const),
  )
  for (let k = 0; k < nz - 1; k += 1)
    for (let j = 0; j < ny - 1; j += 1)
      for (let i = 0; i < nx - 1; i += 1) {
        const v = corners.map(([a, b, c]) => values[at(i + a, j + b, k + c)]!)
        const inside = v.filter((d) => d < 0).length
        if (inside === 0 || inside === 8) continue
        let x = 0
        let y = 0
        let z = 0
        let count = 0
        for (const [a, b] of edges) {
          const va = v[a]!
          const vb = v[b]!
          if (va < 0 === vb < 0) continue
          const t = va / (va - vb)
          const ca = corners[a]!
          const cb = corners[b]!
          x += ca[0] + (cb[0] - ca[0]) * t
          y += ca[1] + (cb[1] - ca[1]) * t
          z += ca[2] + (cb[2] - ca[2]) * t
          count += 1
        }
        x = min[0] + (i + x / count) * step
        y = min[1] + (j + y / count) * step
        z = min[2] + (k + z / count) * step
        const g = gradient(f, x, y, z)
        const d = Math.max(-step / 2, Math.min(step / 2, f(x, y, z)))
        x -= g[0] * d
        y -= g[1] * d
        z -= g[2] * d
        cell[at(i, j, k)] = position.length / 3
        position.push(x, y, z)
        normal.push(...g)
        color.push(...paint(x, y, z, g))
      }

  const index: number[] = []
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    flip ? index.push(a, c, b, b, c, d) : index.push(a, b, c, b, d, c)
  for (let k = 1; k < nz - 1; k += 1)
    for (let j = 1; j < ny - 1; j += 1)
      for (let i = 1; i < nx - 1; i += 1) {
        const s = values[at(i, j, k)]! < 0
        if (s !== values[at(i + 1, j, k)]! < 0)
          quad(
            cell[at(i, j - 1, k - 1)]!,
            cell[at(i, j, k - 1)]!,
            cell[at(i, j - 1, k)]!,
            cell[at(i, j, k)]!,
            !s,
          )
        if (s !== values[at(i, j + 1, k)]! < 0)
          quad(
            cell[at(i - 1, j, k - 1)]!,
            cell[at(i, j, k - 1)]!,
            cell[at(i - 1, j, k)]!,
            cell[at(i, j, k)]!,
            s,
          )
        if (s !== values[at(i, j, k + 1)]! < 0)
          quad(
            cell[at(i - 1, j - 1, k)]!,
            cell[at(i, j - 1, k)]!,
            cell[at(i - 1, j, k)]!,
            cell[at(i, j, k)]!,
            !s,
          )
      }

  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(position), 3),
  )
  geometry.setAttribute(
    'normal',
    new BufferAttribute(new Float32Array(normal), 3),
  )
  geometry.setAttribute(
    'color',
    new BufferAttribute(new Float32Array(color), 3),
  )
  geometry.setIndex(index)
  return geometry
}
