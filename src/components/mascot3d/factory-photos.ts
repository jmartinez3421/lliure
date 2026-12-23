/** Fotos hechas con el propio modelo en `/dev/floki-3d`. */
const files = import.meta.glob<string>('./photos/**/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
const inside = (folder: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(files).flatMap(([path, url]) => {
      const name = path.slice(folder.length, -'.webp'.length)
      return path.startsWith(folder) && !name.includes('/') ? [[name, url]] : []
    }),
  )

/** Una por animación, sin accesorios. */
export const factoryPhotos = inside('./photos/')
/** Una por accesorio, en reposo. */
export const wornPhotos = inside('./photos/worn/')
