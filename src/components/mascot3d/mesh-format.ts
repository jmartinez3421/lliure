/**
 * Formato de `floki.mesh`, que genera `bun run floki:mesh`. Los tres niveles de
 * una pieza comparten vértices: `light` e `ink` solo añaden índices.
 */
export const MESH_PARTS = [
  'torso',
  'ruff',
  'head',
  'ear',
  'tail',
  'thigh',
  'shin',
  'upperArm',
  'forearm',
  'paw',
  'fingers',
  'foot',
  'toe',
] as const

export type MeshPart = (typeof MESH_PARTS)[number]
/** `ink` sirve para contorno y sombra. */
export type MeshDetail = 'full' | 'light' | 'ink'

export type PartMesh = {
  readonly position: Float32Array
  readonly normal: Float32Array
  /** Lineal, de 0 a 1. */
  readonly color: Float32Array
  readonly index: Uint16Array
}

/** Relieve de la cara visto de frente: donde se apoyan ojos y boca. */
export type FaceRelief = {
  readonly x: number
  readonly y: number
  readonly step: number
  readonly columns: number
  readonly rows: number
  readonly z: Float32Array
}

export type FlokiMesh = Readonly<
  Record<MeshPart, Readonly<Record<MeshDetail, PartMesh>>>
> & { readonly face: FaceRelief }

const MAGIC = 0x464c4b33
const DETAILS = ['full', 'light', 'ink'] as const
const RELIEF_SCALE = 256
/** Pasos por eje: menos de 0,03 unidades en la pieza más grande. */
const GRID = 8191
/** Cuántas veces sale cada pieza; las que no están, dos. */
const COPIES: Partial<Record<MeshPart, number>> = {
  torso: 1,
  ruff: 1,
  head: 1,
  tail: 1,
  toe: 8,
}

const toByte = (linear: number) =>
  Math.round(
    255 *
      (linear <= 0.0031308
        ? linear * 12.92
        : 1.055 * linear ** (1 / 2.4) - 0.055),
  )
const toLinear = (byte: number) => {
  const value = byte / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** Triángulos que se dibujan por imagen: color, contorno y, en `full`, sombra. */
export function drawnTriangles(
  mesh: FlokiMesh,
  level: 'full' | 'light',
): number {
  let total = 0
  for (const part of MESH_PARTS) {
    const ink = mesh[part].ink.index.length * (level === 'full' ? 2 : 1)
    const once = (mesh[part][level].index.length + ink) / 3
    total += once * (COPIES[part] ?? 2)
  }
  return total
}

export function encodeMesh(mesh: FlokiMesh): Uint8Array {
  const chunks: Uint8Array[] = []
  const push = (data: Uint8Array | Float32Array | Uint32Array) =>
    chunks.push(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
  // Bytes altos y bajos por separado: se comprimen mucho mejor.
  const push16 = (values: ArrayLike<number>) => {
    const split = new Uint8Array(values.length * 2)
    for (let i = 0; i < values.length; i += 1) {
      split[i] = values[i]! & 0xff
      split[values.length + i] = (values[i]! >> 8) & 0xff
    }
    chunks.push(split)
  }

  /** Diferencias con el anterior: los vecinos se parecen y ocupan poco. */
  const pushSteps = (values: ArrayLike<number>) => {
    let previous = 0
    push16(
      Array.from(values, (value) => {
        const delta = value - previous
        previous = value
        // Zigzag: los saltos pequeños de cualquier signo dan números bajos.
        return ((delta << 1) ^ (delta >> 31)) & 0xffff
      }),
    )
  }

  push(new Uint32Array([MAGIC]))
  for (const part of MESH_PARTS) {
    const { position, normal, color } = mesh[part].full
    const count = position.length / 3
    push(
      new Uint32Array([
        count,
        ...DETAILS.map((detail) => mesh[part][detail].index.length),
      ]),
    )
    const low = [Infinity, Infinity, Infinity]
    const high = [-Infinity, -Infinity, -Infinity]
    position.forEach((value, i) => {
      low[i % 3] = Math.min(low[i % 3]!, value)
      high[i % 3] = Math.max(high[i % 3]!, value)
    })
    push(new Float32Array([...low, ...high]))
    for (let axis = 0; axis < 3; axis += 1) {
      const span = high[axis]! - low[axis]! || 1
      pushSteps(
        Array.from({ length: count }, (_, i) =>
          Math.round(((position[i * 3 + axis]! - low[axis]!) / span) * GRID),
        ),
      )
    }
    for (let axis = 0; axis < 3; axis += 1) {
      push(
        Uint8Array.from({ length: count }, (_, i) =>
          Math.round(normal[i * 3 + axis]! * 127 + 128),
        ),
      )
      push(
        Uint8Array.from({ length: count }, (_, i) =>
          toByte(color[i * 3 + axis]!),
        ),
      )
    }
    for (const detail of DETAILS) pushSteps(mesh[part][detail].index)
  }
  const { face } = mesh
  push(new Float32Array([face.x, face.y, face.step, face.columns, face.rows]))
  push16(Array.from(face.z, (z) => Math.round(z * RELIEF_SCALE)))

  const bytes = new Uint8Array(chunks.reduce((sum, c) => sum + c.length, 0))
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return bytes
}

export function decodeMesh(bytes: Uint8Array): FlokiMesh {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let offset = 0
  const u32 = () => {
    offset += 4
    return view.getUint32(offset - 4, true)
  }
  const f32 = () => {
    offset += 4
    return view.getFloat32(offset - 4, true)
  }
  const u8 = (length: number) => {
    offset += length
    return bytes.subarray(offset - length, offset)
  }
  const u16 = (length: number) => {
    const low = u8(length)
    const high = u8(length)
    return Uint16Array.from(low, (value, i) => value | (high[i]! << 8))
  }

  const steps = (length: number) => {
    let previous = 0
    return u16(length).map((step) => {
      previous = (previous + ((step >>> 1) ^ -(step & 1))) & 0xffff
      return previous
    })
  }

  if (bytes.length < 4 || u32() !== MAGIC)
    throw new Error('floki.mesh no tiene el formato esperado')
  const parts = {} as Record<MeshPart, Record<MeshDetail, PartMesh>>
  for (const part of MESH_PARTS) {
    const count = u32()
    const sizes = DETAILS.map(() => u32())
    const low = [f32(), f32(), f32()]
    const high = [f32(), f32(), f32()]
    const position = new Float32Array(count * 3)
    const normal = new Float32Array(count * 3)
    const color = new Float32Array(count * 3)
    for (let axis = 0; axis < 3; axis += 1) {
      const span = high[axis]! - low[axis]! || 1
      steps(count).forEach((value, i) => {
        position[i * 3 + axis] = low[axis]! + (value / GRID) * span
      })
    }
    for (let axis = 0; axis < 3; axis += 1) {
      u8(count).forEach((value, i) => {
        normal[i * 3 + axis] = (value - 128) / 127
      })
      u8(count).forEach((value, i) => {
        color[i * 3 + axis] = toLinear(value)
      })
    }
    const [full, light, ink] = sizes.map(steps)
    const shared = { position, normal, color }
    parts[part] = {
      full: { ...shared, index: full! },
      light: { ...shared, index: light! },
      ink: { ...shared, index: ink! },
    }
  }
  const [x, y, step, columns, rows] = [f32(), f32(), f32(), f32(), f32()]
  const relief = u16(columns * rows)
  const z = Float32Array.from(
    relief,
    (value) => ((value << 16) >> 16) / RELIEF_SCALE,
  )
  return { ...parts, face: { x, y, step, columns, rows, z } }
}
