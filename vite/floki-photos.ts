import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Las únicas fotos que se pueden escribir. */
const NAMES = new Set([
  'floki-idle-rebel',
  'floki-idle-tired',
  'floki-tap-wink',
  'floki-celebrate-howl',
  'floki-meditate-lotus',
  'floki-breathe-cycle',
  'floki-rest-supine',
  // Una por accesorio de la armería, en reposo.
  'worn/red-bandana',
  'worn/rebel-headband',
  'worn/blizzard-goggles',
  'worn/golden-mat',
  'worn/aurora-aura',
])
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LIMIT = 2_000_000
const PREFIX = 'data:image/webp;base64,'

/**
 * Guarda las fotos de fábrica que genera `/dev/floki-3d`. Solo en el servidor
 * de desarrollo y solo desde este ordenador: el servidor se ve en toda la red.
 */
export function flokiPhotos(): Plugin {
  return {
    name: 'floki-photos',
    apply: 'serve',
    configureServer({ config, middlewares }) {
      const folder = resolve(config.root, 'src/components/mascot3d/photos')
      middlewares.use('/__floki/photos', (request, response) => {
        const finish = (status: number, message: string) => {
          response.statusCode = status
          response.end(message)
        }
        const { host, origin } = request.headers
        if (
          request.method !== 'POST' ||
          !LOCAL.has(request.socket.remoteAddress ?? '') ||
          origin !== `http://${host}`
        ) {
          finish(403, 'Solo desde este ordenador')
          return
        }
        let body = ''
        request.on('data', (chunk: Buffer) => {
          body += chunk.toString()
          if (body.length > LIMIT) request.destroy()
        })
        request.on('end', () => {
          try {
            const { photos, fingerprint } = JSON.parse(body) as {
              photos: Record<string, string>
              fingerprint: string
            }
            const entries = Object.entries(photos)
            if (
              !/^[0-9a-f]{8}$/.test(fingerprint) ||
              entries.some(
                ([name, data]) => !NAMES.has(name) || !data.startsWith(PREFIX),
              )
            ) {
              finish(400, 'Fotos no válidas')
              return
            }
            mkdirSync(resolve(folder, 'worn'), { recursive: true })
            for (const [name, data] of entries) {
              writeFileSync(
                resolve(folder, `${name}.webp`),
                Buffer.from(data.slice(PREFIX.length), 'base64'),
              )
            }
            writeFileSync(
              resolve(folder, 'manifest.json'),
              `${JSON.stringify({ fingerprint }, null, 2)}\n`,
            )
            finish(200, `${entries.length} fotos guardadas`)
          } catch {
            finish(400, 'Fotos no válidas')
          }
        })
      })
    },
  }
}
