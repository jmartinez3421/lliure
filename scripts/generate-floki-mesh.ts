import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import {
  decodeMesh,
  drawnTriangles,
} from '../src/components/mascot3d/mesh-format'
import { buildMeshFile } from './floki3d/build-mesh'

/** Genera la malla de Floki. Uso: `bun run floki:mesh`. */
const bytes = await buildMeshFile()
writeFileSync(
  new URL('../src/components/mascot3d/floki.mesh', import.meta.url),
  bytes,
)
const mesh = decodeMesh(bytes)
console.log(
  `floki.mesh: ${Math.round(gzipSync(bytes).length / 1000)} kB comprimidos, ` +
    `${drawnTriangles(mesh, 'full')} / ${drawnTriangles(mesh, 'light')} triángulos.`,
)
