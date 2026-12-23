import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import {
  MESH_PARTS,
  encodeMesh,
  type FaceRelief,
  type FlokiMesh,
  type MeshPart,
  type PartMesh,
} from '../../src/components/mascot3d/mesh-format'
import type { RawMesh } from './sdf'
import { SHAPES, headSdf } from './shapes'

/** Triángulos por pieza: color y contorno. */
const TARGETS: Record<MeshPart, readonly [full: number, ink: number]> = {
  torso: [14_000, 3_400],
  ruff: [8_000, 4_000],
  head: [22_000, 5_000],
  ear: [3_000, 800],
  tail: [8_000, 3_000],
  thigh: [1_600, 500],
  shin: [2_500, 1_000],
  upperArm: [1_400, 500],
  forearm: [2_400, 1_000],
  paw: [1_500, 500],
  fingers: [1_500, 500],
  foot: [2_200, 600],
  toe: [420, 140],
}
const LIGHT = 0.47

function reduce(raw: RawMesh, [full, ink]: readonly [number, number]) {
  const position = Float32Array.from(raw.position)
  const normal = Float32Array.from(raw.normal)
  const color = Float32Array.from(raw.color)
  // Color y normal cuentan: así no se emborronan los bordes del pelaje.
  const attributes = new Float32Array(position.length * 2)
  for (let i = 0; i < position.length / 3; i += 1) {
    attributes.set(color.subarray(i * 3, i * 3 + 3), i * 6)
    attributes.set(normal.subarray(i * 3, i * 3 + 3), i * 6 + 3)
  }
  const simplify = (
    from: Uint32Array,
    triangles: number,
    colorWeight: number,
  ): Uint32Array =>
    MeshoptSimplifier.simplifyWithAttributes(
      from,
      position,
      3,
      attributes,
      6,
      [colorWeight, colorWeight, colorWeight, 0.3, 0.3, 0.3],
      null,
      // Triángulos enteros, y nunca más de los que hay.
      Math.min(from.length, Math.floor(triangles) * 3),
      1,
    )[0]
  const fine = simplify(Uint32Array.from(raw.index), full, 1.5)
  const light = simplify(fine, full * LIGHT, 1.5)
  const outline = simplify(fine, ink, 0)

  // Solo quedan los vértices de `full`, en el orden en que se usan.
  const [remap, unique] = MeshoptEncoder.reorderMesh(fine, true, true)
  const pick = (source: Float32Array) => {
    const out = new Float32Array(unique * 3)
    remap.forEach((to, from) => {
      if (to !== 0xffffffff)
        out.set(source.subarray(from * 3, from * 3 + 3), to * 3)
    })
    return out
  }
  if (unique > 65_535) throw new Error('Demasiados vértices para un índice')
  const shared = {
    position: pick(position),
    normal: pick(normal),
    color: pick(color),
  }
  const part = (index: Uint32Array, ordered = false): PartMesh => ({
    ...shared,
    index: Uint16Array.from(index, (i) => (ordered ? i : remap[i]!)),
  })
  return { full: part(fine, true), light: part(light), ink: part(outline) }
}

function faceRelief(): FaceRelief {
  const [x, y, step, columns, rows] = [-36, 10, 1, 73, 57]
  const z = new Float32Array(columns * rows)
  for (let row = 0; row < rows; row += 1)
    for (let column = 0; column < columns; column += 1) {
      let depth = 72
      for (let i = 0; i < 80; i += 1)
        depth -= headSdf(x + column * step, y + row * step, depth) * 0.6
      z[row * columns + column] = depth
    }
  return { x, y, step, columns, rows, z }
}

/** Contenido de `src/components/mascot3d/floki.mesh`. */
export async function buildMeshFile(): Promise<Uint8Array> {
  await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready])
  const parts = Object.fromEntries(
    MESH_PARTS.map((part) => [part, reduce(SHAPES[part](), TARGETS[part])]),
  )
  return encodeMesh({ ...parts, face: faceRelief() } as FlokiMesh)
}
