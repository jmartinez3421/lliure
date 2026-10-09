import { useEffect, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import type { UserProfile } from '@/domain/profile/types'

/**
 * Carga el perfil de forma tolerante: si la persistencia no está disponible
 * (p. ej. sin IndexedDB) no rompe la pantalla, solo devuelve `loaded: true`
 * sin perfil.
 */
export function useProfile() {
  const repositories = useRepositoriesOrNull()
  const [profile, setProfile] = useState<UserProfile | undefined>(undefined)
  const [loaded, setLoaded] = useState(repositories === undefined)

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.profile
      .get()
      .then((value) => {
        if (active) {
          setProfile(value)
          setLoaded(true)
        }
      })
      .catch(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [repositories])

  return { profile, loaded, repositories }
}
