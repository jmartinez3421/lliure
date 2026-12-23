export type NavId = 'path' | 'calm' | 'explore' | 'den'

/** Prefijos de ruta que pertenecen a cada destino de la cápsula. */
const NAV_ROOTS: Record<Exclude<NavId, 'path'>, readonly string[]> = {
  calm: ['/wellness'],
  explore: ['/explore', '/routines', '/exercises'],
  den: ['/den', '/progress', '/settings', '/data'],
}

/** Destino activo para una ruta, incluidas sus pantallas de detalle. */
export function activeNavId(pathname: string): NavId | undefined {
  if (pathname === '/') return 'path'
  for (const [id, roots] of Object.entries(NAV_ROOTS)) {
    if (
      roots.some((root) => pathname === root || pathname.startsWith(`${root}/`))
    ) {
      return id as NavId
    }
  }
  return undefined
}
