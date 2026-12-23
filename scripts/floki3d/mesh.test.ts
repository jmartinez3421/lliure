import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import {
  decodeMesh,
  drawnTriangles,
  encodeMesh,
} from '../../src/components/mascot3d/mesh-format'
import { buildMeshFile } from './build-mesh'

const bytes = new Uint8Array(readFileSync('src/components/mascot3d/floki.mesh'))

describe('malla de Floki', () => {
  it('cabe en el presupuesto', () => {
    const mesh = decodeMesh(bytes)
    expect(drawnTriangles(mesh, 'full')).toBeLessThanOrEqual(143_000)
    expect(drawnTriangles(mesh, 'light')).toBeLessThanOrEqual(70_000)
    expect(gzipSync(bytes).length).toBeLessThanOrEqual(600_000)
  })

  it('codificar y leer conserva la forma', () => {
    const once = decodeMesh(bytes)
    const again = decodeMesh(encodeMesh(once))
    expect(again.head.full.index).toEqual(once.head.full.index)
    expect(again.head.full.position[0]).toBeCloseTo(
      once.head.full.position[0]!,
      2,
    )
    expect(again.face.z).toEqual(once.face.z)
  })

  it('rechaza un archivo que no es una malla', () => {
    expect(() => decodeMesh(new Uint8Array(64))).toThrow('floki.mesh')
  })

  it('está al día con las formas', async () => {
    const fresh = await buildMeshFile()
    expect(gzipSync(fresh).equals(gzipSync(bytes))).toBe(true)
  }, 30_000)
})
