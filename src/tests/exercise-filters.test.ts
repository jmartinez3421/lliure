import { describe, expect, it } from 'vitest'
import { exercises } from '@/content'
import type { Exercise } from '@/domain/exercise/types'
import {
  EMPTY_FILTERS,
  activeFilterCount,
  filterSummary,
  matchesFilters,
  type ExerciseFilters,
  type FilterContext,
} from '@/features/exercises/filters'

const ctx: FilterContext = {
  isFavorite: () => false,
  customIds: new Set<string>(),
  profileEquipment: [],
  locale: 'es',
}

const label = (key: string) => key.split('.').at(-1) ?? key

function run(filters: Partial<ExerciseFilters>, context: FilterContext = ctx) {
  return exercises.filter((exercise) =>
    matchesFilters(exercise, { ...EMPTY_FILTERS, ...filters }, context),
  )
}

function hasDiacritic(exercise: Exercise): boolean {
  return /[áéíóúñ]/i.test(exercise.name.es)
}

describe('exercise filters', () => {
  it('counts every active control', () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0)
    expect(
      activeFilterCount({
        ...EMPTY_FILTERS,
        region: 'hip-adductors',
        method: 'pnf',
        favoritesOnly: true,
      }),
    ).toBe(3)
  })

  it('keeps everything when nothing is filtered', () => {
    expect(run({})).toHaveLength(exercises.length)
  })

  it('only returns exercises of the chosen region and method', () => {
    const filtered = run({ region: 'ankle-foot', method: 'dynamic' })
    expect(filtered.length).toBeGreaterThan(0)
    for (const exercise of filtered) {
      expect(exercise.regions).toContain('ankle-foot')
      expect(exercise.methods).toContain('dynamic')
    }
  })

  it('filters by favourites and by own exercises', () => {
    const favourite = exercises[0]!
    const filtered = run(
      { favoritesOnly: true },
      { ...ctx, isFavorite: (id) => id === favourite.id },
    )
    expect(filtered.map((exercise) => exercise.id)).toEqual([favourite.id])

    const own = run(
      { customOnly: true },
      { ...ctx, customIds: new Set([favourite.id]) },
    )
    expect(own.map((exercise) => exercise.id)).toEqual([favourite.id])
  })

  it('ignores case and accents in the query', () => {
    const accented = exercises.find(hasDiacritic)!
    const query = accented.name.es
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
    expect(run({ query }).map((exercise) => exercise.id)).toContain(accented.id)
  })

  it('returns nothing for an impossible combination', () => {
    expect(
      run({ region: 'neck', equipment: 'kettlebell', method: 'foam-rolling' }),
    ).toHaveLength(0)
  })

  it('summarizes every active filter exactly once', () => {
    const filters = {
      ...EMPTY_FILTERS,
      region: 'knee' as const,
      sport: exercises[0]!.sports[0]!,
      favoritesOnly: true,
    }
    expect(filterSummary(filters, label)).toHaveLength(
      activeFilterCount(filters),
    )
  })

  it('summarizes the active filters with their labels', () => {
    expect(
      filterSummary(
        { ...EMPTY_FILTERS, region: 'hip-adductors', method: 'pnf' },
        label,
      ),
    ).toEqual(['hip-adductors', 'pnf'])
    expect(filterSummary(EMPTY_FILTERS, label)).toEqual([])
  })
})
