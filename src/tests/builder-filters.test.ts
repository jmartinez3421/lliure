import { describe, expect, it } from 'vitest'
import {
  EMPTY_BUILDER_FILTERS,
  activeBuilderFilterCount,
  builderFilterLabels,
} from '@/features/routines/builder-filters'

const t = (key: string) => key

describe('builder filters', () => {
  it('counts only the active filters', () => {
    expect(activeBuilderFilterCount(EMPTY_BUILDER_FILTERS)).toBe(0)
    expect(
      activeBuilderFilterCount({
        region: 'knee',
        equipment: 'all',
        method: 'static',
      }),
    ).toBe(2)
  })

  it('describes the active filters in reading order', () => {
    expect(
      builderFilterLabels(
        { region: 'knee', equipment: 'band', method: 'all' },
        t,
      ),
    ).toEqual(['enums.regions.knee', 'enums.equipment.band'])
  })
})
