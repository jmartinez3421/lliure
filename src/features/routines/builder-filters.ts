import type { BodyRegion, Equipment, Method } from '@/domain/shared/taxonomy'

/** Filtros del selector de ejercicios del constructor de rutinas. */
export type BuilderFilters = {
  region: BodyRegion | 'all'
  equipment: Equipment | 'all'
  method: Method | 'all'
}

export const EMPTY_BUILDER_FILTERS: BuilderFilters = {
  region: 'all',
  equipment: 'all',
  method: 'all',
}

export const BUILDER_REGIONS: BodyRegion[] = [
  'ankle-foot',
  'knee',
  'hip-adductors',
  'thoracic-spine',
  'shoulder-scapula',
  'wrist-elbow',
  'neck',
  'full-body',
]

export const BUILDER_EQUIPMENT: Equipment[] = [
  'none',
  'wall',
  'band',
  'pvc',
  'bar',
  'bench',
  'box',
  'foam-roller',
  'kettlebell',
  'dumbbell',
  'chair',
  'towel',
  'slider',
  'mat',
  'pull-up-bar',
  'steps',
]

export const BUILDER_METHODS: Method[] = [
  'car',
  'dynamic',
  'static',
  'pnf',
  'isometric',
  'loaded-rom',
  'loaded-stretch',
  'eccentric',
  'foam-rolling',
  'breathing',
]

/** Número de filtros activos (el buscador no cuenta). */
export function activeBuilderFilterCount(filters: BuilderFilters): number {
  return [filters.region, filters.equipment, filters.method].filter(
    (value) => value !== 'all',
  ).length
}

/** Etiquetas legibles de los filtros activos, para el resumen. */
export function builderFilterLabels(
  filters: BuilderFilters,
  t: (key: string) => string,
): string[] {
  const labels: string[] = []
  if (filters.region !== 'all')
    labels.push(t(`enums.regions.${filters.region}`))
  if (filters.equipment !== 'all') {
    labels.push(t(`enums.equipment.${filters.equipment}`))
  }
  if (filters.method !== 'all')
    labels.push(t(`enums.methods.${filters.method}`))
  return labels
}
