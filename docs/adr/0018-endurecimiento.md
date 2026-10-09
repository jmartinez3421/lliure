# ADR 0018 — Endurecimiento 1.0.0

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Antes de cerrar el MVP (1.0.0) hay que endurecer: accesibilidad, cobertura de lo crítico,
limpieza de código muerto, revisión editorial del contenido y migración de datos antiguos.

## Decisión

- **Accesibilidad**: test automatizado con **axe** (`vitest-axe`) sobre las pantallas clave
  (`/today`, `/exercises`, `/routines`, `/progress`, `/profile`). Se corrigió el orden de
  encabezados creando `SectionTitle`, que renderiza `<h2>` (el `Card.Title` por defecto usa
  `<h3>`). `color-contrast` queda desactivado en tests (axe no lo evalúa bien en happy-dom).
- **Cobertura**: script `bun run test:coverage` (V8) acotado a `src/domain` y
  `src/application`. Resultado 1.0.0: ~86 % sentencias, ~90 % líneas, ~76 % ramas. No se
  imponen umbrales para no volver frágil el CI.
- **Código muerto**: eliminados tipos sin uso (`ExerciseName`, `PlayerStatus`), el adaptador
  `infrastructure/platform` (sin uso) y los `.gitkeep` de directorios ya poblados.
- **Revisión editorial**: `content:validate` incorpora `BANNED_PHRASES` (p. ej.
  «desbloquear», «detox», «eliminar lactato», «romper fascia», «previene lesiones») como
  errores que rompen el build, más un test que lo verifica.
- **Traducción del contenido**: todo el contenido largo (resúmenes, instrucciones, cues,
  errores, señales de parada, notas de seguridad y protocolos de evaluación) está en
  es/ca/en; `content:validate` exige las tres lenguas para que no se pierdan.
- **Migración**: `normalizeImportBundle` rellena los datos que falten de un export antiguo y
  rechaza archivos ajenos o de `schemaVersion` futuro.
- **Changelog** 1.0.0 y `version` del paquete a `1.0.0`.

## Consecuencias

- Cualquier PR debe pasar `test` (incluye axe) y `content:validate` (incluye lenguaje).
- Las métricas de cobertura se reportan, no bloquean; si se endurecen, se acotan antes.
- La traducción del contenido largo a catalán/inglés sigue pendiente (limitación conocida).
