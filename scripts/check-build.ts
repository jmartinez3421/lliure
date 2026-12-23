import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { buildIssues } from './build-budget'

/** Comprueba el build recién hecho. Uso: `tsx scripts/check-build.ts [carpeta]`. */
const dist = resolve(process.argv[2] ?? 'dist')
const assets = resolve(dist, 'assets')
const issues = buildIssues({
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
