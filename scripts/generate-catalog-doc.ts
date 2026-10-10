import { writeFileSync } from 'node:fs'
import { buildCatalogMarkdown } from '../src/content/catalog-doc'
import { contentManifest } from '../src/content/content-manifest'

/**
 * Genera `docs/CATALOG.md` a partir del contenido. Uso:
 * `bun run content:docs`.
 */
writeFileSync(
  new URL('../docs/CATALOG.md', import.meta.url),
  buildCatalogMarkdown(contentManifest),
)

console.log('docs/CATALOG.md generado.')
