import type { UserProfile } from '../profile/types'
import { sportCatalog } from './catalog'
import type { SportCatalog } from './types'
import { deriveUserSportProfiles } from './normalize'

/**
 * Migración idempotente del perfil de la V1 al modelo multideporte.
 *
 * - Conserva `sports` y `weeklySessions` (legado) para no romper historial.
 * - Añade `sportProfiles` con defaults conservadores si faltaba.
 * - Si ya existe `sportProfiles`, devuelve el mismo objeto (idempotente).
 *
 * No borra datos desconocidos: solo añade el campo que falta.
 */
export function migrateProfileToMultisport(
  profile: UserProfile,
  catalog: SportCatalog = sportCatalog,
): UserProfile {
  if (profile.sportProfiles && profile.sportProfiles.length > 0) {
    return profile
  }
  return {
    ...profile,
    sportProfiles: deriveUserSportProfiles(profile, catalog),
  }
}

/** Aplica la migración a una lista de perfiles sin mutar la original. */
export function migrateProfilesToMultisport(
  profiles: UserProfile[],
  catalog: SportCatalog = sportCatalog,
): UserProfile[] {
  return profiles.map((profile) => migrateProfileToMultisport(profile, catalog))
}
