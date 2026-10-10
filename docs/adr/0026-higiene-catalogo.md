# ADR 0026 — Higiene del catálogo: duplicados documentados, validadores de grafo y documentación autogenerada

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El catálogo tenía parejas casi duplicadas **sin marcar** (`hip-90-90-switch` /
`ninety-ninety-hip-switch`, `shoulder-car` / `shoulder-cars`, `cat-camel` / `cat-cow`,
`open-book` / `open-book-rotation`, `cervical-rotation` / `neck-controlled-rotation`),
relaciones de progresión con **ciclos** y una **cobertura de metadatos desigual**.
`content:validate` no detectaba nada de esto.

## Decisión

1. **Duplicados documentados.** Nuevo campo `Exercise.duplicateOf` (id del canónico). El
   validador exige que resuelva, no sea self y no forme ciclos; la **biblioteca oculta** los
   duplicados, pero siguen **resolviéndose por id/slug**, de modo que rutinas y logs antiguos
   no se rompen (no se reescriben datos).
2. **Validadores de grafo** en `validateContent`:
   - `duplicate-exercise`: dos ejercicios con el mismo nombre (normalizado) y regiones sin
     `duplicateOf` documentado.
   - `relation-cycle`: ciclos en el grafo de progresiones (regresiones y progresiones son
     inversas; basta con una para no dar falsos positivos).
   - `alias-collision`: un alias que coincide con un id/slug existente.
   - `duplicate-self` / `unknown-duplicate-ref`.
   El validador **destapó y se corrigió** un ciclo real (`soleus-stretch` ⇄
   `gastrocnemius-stretch`).
3. **Documentación autogenerada.** `buildCatalogMarkdown` (`src/content/catalog-doc.ts`) genera
   `docs/CATALOG.md` (ejercicios, rutinas, evaluaciones y **cobertura de metadatos**). Script
   `bun run content:docs`; un **test** falla si el fichero deja de estar sincronizado.
4. **Cobertura visible.** El doc reporta el nº de ejercicios con capacidades/acciones/fases/
   complejidad/impacto/alternativas/media/duplicados, para priorizar el relleno **sin bloquear
   el build**.

## Consecuencias

- No hay duplicados visibles sin intención documentada.
- Todas las relaciones resuelven y no hay ciclos.
- La documentación del catálogo no puede derivar (test).
- **Pendiente (editorial, no bloqueante):** completar `alternatives`/`media`/`complexity`/
  `impact` en los 94 ejercicios, señales de parada específicas por movimiento (hoy los
  multideporte usan una genérica en ca/en), ampliación de planes por familia y las nuevas
  categorías de ejercicio. Se priorizará con la cobertura del doc y revisión editorial.
