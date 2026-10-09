import { useCallback, useEffect, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import type { Favorite, FavoriteRefType } from '@/domain/profile/types'
import { newId } from '@/lib/id'

export function useFavorites() {
  const repositories = useRepositoriesOrNull()
  const [favorites, setFavorites] = useState<Favorite[]>([])

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.favorites
      .list()
      .then((list) => {
        if (active) setFavorites(list)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  const isFavorite = useCallback(
    (refType: FavoriteRefType, refId: string) =>
      favorites.some(
        (favorite) => favorite.refType === refType && favorite.refId === refId,
      ),
    [favorites],
  )

  const toggle = useCallback(
    async (refType: FavoriteRefType, refId: string) => {
      if (!repositories) return
      const existing = favorites.find(
        (favorite) => favorite.refType === refType && favorite.refId === refId,
      )
      if (existing) {
        await repositories.favorites.remove(existing.id).catch(() => undefined)
        setFavorites((current) =>
          current.filter((favorite) => favorite.id !== existing.id),
        )
        return
      }
      const favorite: Favorite = {
        id: newId(),
        refType,
        refId,
        createdAt: new Date().toISOString(),
      }
      await repositories.favorites.add(favorite).catch(() => undefined)
      setFavorites((current) => [...current, favorite])
    },
    [favorites, repositories],
  )

  return { favorites, isFavorite, toggle }
}
