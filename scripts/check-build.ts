import { readFileSync, readdirSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { buildIssues } from './build-budget'

/** Comprueba el build recién hecho. Uso: `tsx scripts/check-build.ts [carpeta]`. */
const dist = resolve(process.argv[2] ?? 'dist')
const assets = resolve(dist, 'assets')
const photos = readdirSync('src/components/mascot3d/photos', {
  recursive: true,
  encoding: 'utf8',
})
  .filter((path) => path.endsWith('.webp'))
  .map((path) => basename(path, '.webp'))
const issues = buildIssues({
  photos,
  html: readFileSync(resolve(dist, 'index.html'), 'utf8'),
  files: readdirSync(assets).map((name) => {
    const bytes = readFileSync(resolve(assets, name))
    const gzip = name.endsWith('.mesh') ? gzipSync(bytes).length : undefined
    return { name, bytes, gzip }
  }),
})
for (const issue of issues) console.error(`ERROR build: ${issue}`)
console.log(`Build: ${issues.length} errores.`)
if (issues.length > 0) process.exit(1)
