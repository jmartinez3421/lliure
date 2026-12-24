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

  it.each(['paw', 'fingers'] as const)(
    '%s: la palma tiene almohadillas y el dorso no',
    (name) => {
      const { position, color } = decodeMesh(bytes)[name].full
      // Lo que asoma por cada cara: claro es pelo; oscuro, almohadilla.
      const darkest = (side: 1 | -1) => {
        let dark = 1
        for (let i = 0; i < position.length; i += 3) {
          const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!]
          // Las rayas entre dedos no cuentan.
          if (name === 'fingers' && Math.abs(x) > 1.6) continue
          if (z * side > 2.5 && y < 0) dark = Math.min(dark, color[i]!)
        }
        return dark
      }
      expect(darkest(-1)).toBeLessThan(0.45)
      expect(darkest(1)).toBeGreaterThan(0.85)
    },
  )

  it('rechaza un archivo que no es una malla', () => {
    expect(() => decodeMesh(new Uint8Array(64))).toThrow('floki.mesh')
  })

  it('está al día con las formas', async () => {
    const fresh = await buildMeshFile()
    expect(gzipSync(fresh).equals(gzipSync(bytes))).toBe(true)
  }, 30_000)
})
