import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import type { Plugin } from 'vite'

type BuiltFile = { readonly path: string; readonly bytes: Uint8Array }

/** Rellena `sw.js` con los archivos del build y una versión sacada de ellos. */
export function serviceWorkerCode(
  template: string,
  built: readonly BuiltFile[],
): string {
  const files = built
    .filter(({ path }) => path !== 'sw.js')
    .map(({ path, bytes }) => ({
      url: path === 'index.html' ? '/' : `/${path}`,
      bytes,
    }))
    .sort((a, b) => (a.url < b.url ? -1 : 1))
  const hash = createHash('sha256').update(template)
  for (const { url, bytes } of files) hash.update(url).update(bytes)
  // Con función: en un texto, `$` tendría un significado especial.
  const version = JSON.stringify(hash.digest('hex').slice(0, 12))
  const list = JSON.stringify(files.map(({ url }) => url))
  return template
    .replace('__VERSION__', () => version)
    .replace('__FILES__', () => list)
}

/** Escribe `sw.js` al acabar el build, para que la web funcione sin conexión. */
export function serviceWorker(): Plugin {
  let outDir = ''
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    // `writeBundle` no corre si el build falla; `public` ya está copiado.
    writeBundle() {
      const files = readdirSync(outDir, {
        recursive: true,
        withFileTypes: true,
      })
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry) => {
          const full = resolve(entry.parentPath, entry.name)
          return {
            path: full.slice(outDir.length + 1).replaceAll(sep, '/'),
            bytes: readFileSync(full),
          }
        })
      const template = readFileSync(
        resolve(import.meta.dirname, 'sw.js'),
        'utf8',
      )
      writeFileSync(
        resolve(outDir, 'sw.js'),
        serviceWorkerCode(template, files),
      )
    },
  }
}
