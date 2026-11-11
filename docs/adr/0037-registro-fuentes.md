# ADR 0037 — Registro de fuentes y evidencia

- **Fecha:** 2026-11-11
- **Estado:** aceptado
- **Contexto:** los 94 ejercicios declaraban un nivel de evidencia, pero
  `src/content/sources/sources.ts` estaba vacío. No se podía auditar por qué un ejercicio
  era `moderate`/`high` ni enlazar una revisión.

## Decisión

- `Source` incluye `doi`, `pmid`, `year`, `kind` y `url`, además de `id` y `label`.
- Cada `EvidenceReference` puede llevar `sourceId` y `note`.
- `content:validate` comprueba que `sourceId` exista y avisa si una evidencia
  `moderate`/`high` no declara fuente.
- Los niveles se asignan con esta regla:
  - `high`: varias revisiones sistemáticas/metaanálisis consistentes.
  - `moderate`: al menos una revisión/metaanálisis o varios ECA con limitaciones.
  - `limited`: un ECA, observacional o extrapolación.
  - `low`: mecanística o estudios pequeños.
  - `expert-practice`/`expert-consensus`: sin evidencia directa.
- Si no hay una fuente que apoye la afirmación, se baja el nivel; no se sube para
  parecer más científico.
- El metaanálisis de Copenhagen PMID 40827942 está retractado (PMID 41975640) y no se
  usa como evidencia principal.

## Consecuencias

- La ficha puede mostrar la fuente y su nota.
- El contenido nuevo exige trazabilidad; el backfill histórico se completa por regiones.
- Las notas deben decir qué apoya y qué no la fuente; no se extrapolan poblaciones.
