import type { Exercise } from '@/domain/exercise/types'
import type {
  MovementAction,
  MovementCapacity,
  SessionPhase,
} from '@/domain/sports'
import type {
  BodyRegion,
  Equipment,
  Method,
  Sport,
} from '@/domain/shared/taxonomy'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { sportCatalog, sportNameKey } from '@/domain/sports'

export type Impact = 'none' | 'low' | 'moderate' | 'high'
export type AnyFilter<T extends string> = 'all' | T

/**
 * Estado de la biblioteca: un único objeto con buscador y filtros. La lógica
 * vive aquí (pura) para poder probarla sin DOM.
 */
export type ExerciseFilters = {
  query: string
  region: AnyFilter<BodyRegion>
  method: AnyFilter<Method>
  equipment: AnyFilter<Equipment>
  sport: AnyFilter<Sport>
  capacity: AnyFilter<MovementCapacity>
  action: AnyFilter<MovementAction>
  phase: AnyFilter<SessionPhase>
  impact: AnyFilter<Impact>
  favoritesOnly: boolean
  customOnly: boolean
  onlyMyEquipment: boolean
}

export type FilterContext = {
  isFavorite: (id: string) => boolean
  customIds: ReadonlySet<string>
  profileEquipment: readonly Equipment[]
  locale: SupportedLocale
}

/** Función de traducción (`t` de i18next o equivalente). */
export type Translate = (key: string) => string

export const EMPTY_FILTERS: ExerciseFilters = {
  query: '',
  region: 'all',
  method: 'all',
  equipment: 'all',
  sport: 'all',
  capacity: 'all',
  action: 'all',
  phase: 'all',
  impact: 'all',
  favoritesOnly: false,
  customOnly: false,
  onlyMyEquipment: false,
}

const SINGLE_SELECTS = [
  'region',
  'method',
  'equipment',
  'sport',
  'capacity',
  'action',
  'phase',
  'impact',
] as const

/** Normaliza para buscar: sin mayúsculas y sin acentos. */
export function normalizeQuery(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

export function activeFilterCount(filters: ExerciseFilters): number {
  const selects = SINGLE_SELECTS.filter((key) => filters[key] !== 'all').length
  const toggles = [
    filters.favoritesOnly,
    filters.customOnly,
    filters.onlyMyEquipment,
  ].filter(Boolean).length
  return selects + toggles
}

export function matchesFilters(
  exercise: Exercise,
  filters: ExerciseFilters,
  ctx: FilterContext,
): boolean {
  if (filters.favoritesOnly && !ctx.isFavorite(exercise.id)) return false
  if (filters.customOnly && !ctx.customIds.has(exercise.id)) return false
  if (filters.onlyMyEquipment) {
    const required = exercise.equipment.filter((item) => item !== 'none')
    if (!required.every((item) => ctx.profileEquipment.includes(item))) {
      return false
    }
  }
  if (filters.region !== 'all' && !exercise.regions.includes(filters.region)) {
    return false
  }
  if (filters.method !== 'all' && !exercise.methods.includes(filters.method)) {
    return false
  }
  if (
    filters.equipment !== 'all' &&
    !exercise.equipment.includes(filters.equipment)
  ) {
    return false
  }
  if (filters.sport !== 'all' && !exercise.sports.includes(filters.sport)) {
    return false
  }
  if (
    filters.capacity !== 'all' &&
    !(exercise.capacities ?? []).includes(filters.capacity)
  ) {
    return false
  }
  if (
    filters.action !== 'all' &&
    !(exercise.actions ?? []).includes(filters.action)
  ) {
    return false
  }
  if (
    filters.phase !== 'all' &&
    !(exercise.phases ?? []).includes(filters.phase)
  ) {
    return false
  }
  if (filters.impact !== 'all' && exercise.impact !== filters.impact) {
    return false
  }

  const query = normalizeQuery(filters.query)
  if (!query) return true
  const haystack = normalizeQuery(
    [
      localize(exercise.name, ctx.locale),
      localize(exercise.summary, ctx.locale),
      ...exercise.aliases,
      ...exercise.goals,
      ...exercise.regions,
      ...(exercise.capacities ?? []),
      ...(exercise.actions ?? []),
    ].join(' '),
  )
  return haystack.includes(query)
}

/**
 * Etiquetas legibles de los filtros activos, en orden de lectura. La UI las
 * une con comas; el módulo no conoce React ni i18next.
 */
export function filterSummary(
  filters: ExerciseFilters,
  t: Translate,
): string[] {
  const labels: string[] = []
  const push = (key: string) => labels.push(t(key))

  if (filters.region !== 'all') push(`enums.regions.${filters.region}`)
  if (filters.method !== 'all') push(`enums.methods.${filters.method}`)
  if (filters.sport !== 'all') push(sportNameKey(sportCatalog, filters.sport))
  if (filters.equipment !== 'all') push(`enums.equipment.${filters.equipment}`)
  if (filters.capacity !== 'all') push(`enums.capacities.${filters.capacity}`)
  if (filters.action !== 'all') push(`enums.actions.${filters.action}`)
  if (filters.phase !== 'all') push(`enums.phases.${filters.phase}`)
  if (filters.impact !== 'all') push(`enums.impacts.${filters.impact}`)
  if (filters.favoritesOnly) push('exercises.filters.favorites')
  if (filters.onlyMyEquipment) push('exercises.filters.myEquipment')
  if (filters.customOnly) push('customExercises.mine')

  return labels
}
