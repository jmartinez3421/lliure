/*
 * Service worker de la versión web. `vite/service-worker.ts` rellena la versión
 * y la lista de archivos en cada build. Guarda la app entera al instalarse y
 * la sirve siempre de ahí. Una versión nueva espera a que se cierre la app:
 * así nunca se mezclan trozos de dos versiones.
 */
const VERSION = __VERSION__
const FILES = __FILES__
const PREFIX = 'lliure-'
const CACHE = PREFIX + VERSION

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(
        FILES.map(
          (url) =>
            new Request(url, {
              // Los de `assets` llevan huella en el nombre: no caducan.
              cache: url.startsWith('/assets/') ? 'default' : 'reload',
            }),
        ),
      ),
    ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Cualquier ruta de la app es la portada; el router decide la pantalla.
  const key = request.mode === 'navigate' ? '/' : url.pathname
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(key, { ignoreVary: true }))
      .then((cached) => cached ?? fetch(request)),
  )
})
