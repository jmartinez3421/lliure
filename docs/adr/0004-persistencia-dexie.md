# ADR 0004 — Persistencia IndexedDB con Dexie

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El dominio no debe conocer el almacenamiento. Se necesitan repositorios con migraciones
forward-only, seed versionado y export/import. `localStorage` queda prohibido para
sesiones y evaluaciones.

## Decisión

Implementar los puertos web con **Dexie** detrás de las interfaces de repositorio.
`dexie-react-hooks` (`useLiveQuery`) se usa solo en la capa de features para lectura
reactiva; la UI nunca importa Dexie directamente. Un adaptador nativo (p. ej. SQLite)
es sustituible detrás de los mismos puertos.

## Consecuencias

- Migraciones versionadas (`001_initial`, …) y tabla `schema_migrations`.
- Export JSON con `schemaVersion` y `exportedAt`; backup antes de import destructivo.
- Coste ~14 KB gzip (aceptable para app offline).
- Prohibido persistir métricas derivables salvo caché invalidada explícitamente.
