import type { WolfOutfit } from '@/domain/mascot/types'
import { factoryPhotos, wornPhotos } from './factory-photos'

const KEY = 'lliure.floki3d.photo.'
/** Súbelo al cambiar la cara, la malla o un accesorio: caducan las guardadas. */
const LOOK = 7

/**
 * Donde valen las fotos de cada accesorio, hechas en reposo: también al guiñar,
 * para que no se le caiga la ropa a cada toque.
 */
const DRESSED = new Set(['floki-idle-rebel', 'floki-tap-wink'])

/** Nombre de un conjunto; vacío si no lleva nada. */
const nameOf = (outfit: WolfOutfit = {}): string =>
  Object.entries(outfit)
    .filter(([, id]) => id)
    .map(([slot, id]) => `${slot}=${id}`)
    .sort()
    .join('&')

type Kept = { look: number; outfit: string; picture: string }

function kept(clipId: string): Kept | undefined {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY + clipId) ?? '')
    const { look, outfit, picture } = (saved ?? {}) as Partial<Kept>
    return look === LOOK &&
      typeof outfit === 'string' &&
      picture?.startsWith('data:image/')
      ? { look, outfit, picture }
      : undefined
  } catch {
    return undefined
  }
}

/** La que hizo este aparato con esa ropa. */
export function ownPhoto(
  clipId: string,
  outfit?: WolfOutfit,
): string | undefined {
  const wanted = nameOf(outfit)
  if (!wanted) return undefined
  const saved = kept(clipId)
  return saved?.outfit === wanted ? saved.picture : undefined
}

/**
 * Foto de Floki para enseñar mientras no se mueve: la propia o la de fábrica.
 * Las de fábrica llevan un solo accesorio: manda el que se prueba (`trying`).
 */
export function photoFor(
  clipId: string,
  outfit?: WolfOutfit,
  trying?: string,
): string | undefined {
  const own = ownPhoto(clipId, outfit)
  if (own) return own
  const worn = DRESSED.has(clipId) ? Object.values(outfit ?? {}) : []
  const shown = [trying, ...worn].find((id) => id && wornPhotos[id])
  return (shown && wornPhotos[shown]) || factoryPhotos[clipId]
}

/** Guarda la última foto con ropa de una animación. Sin ropa vale la de fábrica. */
export function keepPhoto(
  clipId: string,
  outfit: WolfOutfit | undefined,
  picture: string,
): void {
  const name = nameOf(outfit)
  if (!name) return
  try {
    localStorage.setItem(
      KEY + clipId,
      JSON.stringify({ look: LOOK, outfit: name, picture } satisfies Kept),
    )
  } catch {
    // Sin sitio, la próxima vez se vuelve a ver la de fábrica un instante.
  }
}

/** Si esa ropa cambia algo en la foto. */
export const isDressed = (outfit?: WolfOutfit): boolean => nameOf(outfit) !== ''
