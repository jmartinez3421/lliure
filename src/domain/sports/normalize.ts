import type { UserProfile, Weekday } from '../profile/types'
import type { BodyRegion, SportId } from '../shared/taxonomy'
import type {
  DemandVector,
  MovementAction,
  MovementCapacity,
  SportCatalog,
  SportProfile,
  SportSessionType,
  LoadSignal,
  UserSportProfile,
} from './types'

/** Índice id → perfil para resolver deportes sin enumerarlos. */
export function indexSports(catalog: SportCatalog): Map<SportId, SportProfile> {
  return new Map(catalog.sports.map((sport) => [sport.id, sport]))
}

export function getSport(
  catalog: SportCatalog,
  id: SportId,
): SportProfile | undefined {
  return catalog.sports.find((sport) => sport.id === id)
}

/** Normaliza un mapa de pesos 0–1 dividiendo por el máximo. */
export function normalizeWeights<T extends string>(
  weights: Partial<Record<T, number>>,
): Partial<Record<T, number>> {
  const entries = Object.entries(weights) as [T, number | undefined][]
  let max = 0
  for (const [, value] of entries) max = Math.max(max, value ?? 0)
  if (max <= 0) return {}
  const normalized: Partial<Record<T, number>> = {}
  for (const [key, value] of entries) {
    normalized[key] = (value ?? 0) / max
  }
  return normalized
}

/**
 * Peso relativo de un deporte de usuario. La prioridad manda; la frecuencia
 * reciente modula dentro de un rango acotado para no silenciar deportes
 * secundarios. Son pesos de producto, no probabilidades.
 */
export function sportWeight(userSport: UserSportProfile): number {
  const priority = userSport.priority === 'primary' ? 1 : 0.6
  const frequency = Math.min(1, Math.max(0, userSport.weeklyFrequency) / 4)
  const frequencyFactor = 0.7 + 0.3 * frequency
  return priority * frequencyFactor
}

/**
 * Deriva la selección multideporte de un perfil. Si existe `sportProfiles` se
 * usa tal cual; si no (perfil de la V1) se construye de forma conservadora a
 * partir de `sports`/`weeklySessions` sin escribir en el almacenamiento.
 */
export function deriveUserSportProfiles(
  profile: UserProfile,
  catalog: SportCatalog,
): UserSportProfile[] {
  if (profile.sportProfiles && profile.sportProfiles.length > 0) {
    return profile.sportProfiles
  }
  const byId = indexSports(catalog)
  return profile.sports.map((sportId, index) => {
    const sport = byId.get(sportId)
    return {
      sportId,
      priority: index === 0 ? 'primary' : 'secondary',
      level: 'intermediate',
      weeklyFrequency:
        profile.weeklySessions[sportId] ?? (profile.trainingDays.length || 3),
      sessionMinutes: profile.preferredSessionMinutes,
      days: profile.trainingDays,
      sessionTypes: sport?.sessionTypes ?? ['general'],
    }
  })
}

/**
 * Combina uno o varios deportes en un vector de demanda normalizado. Las
 * demandas compartidas se fusionan (no se concatenan) y las exclusivas se
 * ponderan por el peso del deporte.
 */
export function combineSportDemands(
  userSports: UserSportProfile[],
  catalog: SportCatalog,
): DemandVector {
  const byId = indexSports(catalog)
  const regions: Partial<Record<BodyRegion, number>> = {}
  const capacities: Partial<Record<MovementCapacity, number>> = {}
  const actions: Partial<Record<MovementAction, number>> = {}
  const sessionTypes = new Set<SportSessionType>()
  const loadSignals = new Set<LoadSignal>()

  const active = userSports.filter((userSport) => byId.has(userSport.sportId))
  const totalWeight = active.reduce(
    (sum, userSport) => sum + sportWeight(userSport),
    0,
  )

  for (const userSport of active) {
    const sport = byId.get(userSport.sportId)
    if (!sport) continue
    const weight = sportWeight(userSport) / (totalWeight || 1)
    for (const [region, demand] of Object.entries(sport.regionDemands)) {
      const key = region as BodyRegion
      regions[key] = (regions[key] ?? 0) + weight * (demand ?? 0)
    }
    for (const [capacity, demand] of Object.entries(sport.movementDemands)) {
      const key = capacity as MovementCapacity
      capacities[key] = (capacities[key] ?? 0) + weight * (demand ?? 0)
    }
    for (const action of sport.dominantActions) {
      actions[action] = (actions[action] ?? 0) + weight
    }
    for (const type of userSport.sessionTypes.length > 0
      ? userSport.sessionTypes
      : sport.sessionTypes) {
      sessionTypes.add(type)
    }
    for (const signal of sport.loadSignals) loadSignals.add(signal)
  }

  return {
    regions: normalizeWeights(regions),
    capacities: normalizeWeights(capacities),
    actions: normalizeWeights(actions),
    sessionTypes: [...sessionTypes].sort(),
    loadSignals: [...loadSignals].sort(),
  }
}

/** Regiones más demandadas por encima de un umbral, en orden descendente. */
export function topRegions(
  vector: DemandVector,
  limit = 4,
  threshold = 0.4,
): BodyRegion[] {
  return (Object.entries(vector.regions) as [BodyRegion, number][])
    .filter(([, value]) => value >= threshold)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([region]) => region)
}

/** Resuelve el perfil de catálogo de una actividad (o `undefined`). */
export function sportForActivity(
  catalog: SportCatalog,
  activity: string | undefined,
): SportProfile | undefined {
  if (!activity) return undefined
  return catalog.sports.find(
    (sport) =>
      sport.id === activity ||
      sport.slug === activity ||
      sport.activityAliases?.includes(activity),
  )
}

/**
 * Clave i18n del nombre de un deporte. Devuelve una clave genérica si el id no
 * existe, de modo que la UI nunca renderiza una clave vacía.
 */
export function sportNameKey(catalog: SportCatalog, id: string): string {
  return sportForActivity(catalog, id)?.nameKey ?? 'sports.names.other'
}

/** Deportes que comparten al menos una familia (para "similares"). */
export function sameFamily(catalog: SportCatalog, id: SportId): SportProfile[] {
  const sport = getSport(catalog, id)
  if (!sport) return []
  return catalog.sports.filter(
    (candidate) => candidate.id !== id && candidate.family === sport.family,
  )
}

/** Días de la semana sin duplicados y en orden canónico. */
export function uniqueDays(days: Weekday[]): Weekday[] {
  const order: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  return order.filter((day) => days.includes(day))
}

/** Evaluaciones sugeridas para un deporte (ids de protocolo). */
export function assessmentIdsForSport(
  catalog: SportCatalog,
  sportId: SportId,
): string[] {
  return getSport(catalog, sportId)?.suggestedAssessments ?? []
}

/** Unión ordenada de evaluaciones sugeridas para varios deportes. */
export function suggestedAssessmentIds(
  catalog: SportCatalog,
  sportIds: SportId[],
): string[] {
  const ids = new Set<string>()
  for (const sportId of sportIds) {
    for (const assessmentId of assessmentIdsForSport(catalog, sportId)) {
      ids.add(assessmentId)
    }
  }
  return [...ids].sort()
}
