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
})
