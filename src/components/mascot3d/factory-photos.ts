/** Foto de cada animación, sin accesorios. Se hacen en `/dev/floki-3d`. */
const files = import.meta.glob<string>('./photos/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})

export const factoryPhotos: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => [
      path.slice('./photos/'.length, -'.webp'.length),
      url,
    ]),
  )
