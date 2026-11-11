import { describe, expect, it } from 'vitest'
import { sources } from '@/content/sources/sources'

describe('content sources', () => {
  it('registers the verified sources with identifiers', () => {
    expect(sources).toHaveLength(19)
    expect(sources.find((source) => source.id === 'S1')?.pmid).toBe('26642915')
    expect(sources.find((source) => source.id === 'S7')?.doi).toBe(
      '10.1136/bjsports-2017-098937',
    )
  })

  it('does not use the retracted Copenhagen meta-analysis as evidence', () => {
    expect(sources.some((source) => source.pmid === '40827942')).toBe(false)
    expect(sources.some((source) => source.pmid === '41975640')).toBe(false)
  })
})
