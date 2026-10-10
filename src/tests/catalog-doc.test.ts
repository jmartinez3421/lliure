import { describe, expect, it } from 'vitest'
import committed from '../../docs/CATALOG.md?raw'
import { buildCatalogMarkdown } from '@/content/catalog-doc'
import { contentManifest } from '@/content/content-manifest'

describe('catalog documentation', () => {
  it('docs/CATALOG.md stays in sync with the content', () => {
    expect(committed.trim()).toBe(buildCatalogMarkdown(contentManifest).trim())
  })
})
