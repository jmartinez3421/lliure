# ADR 0009 — Modelo de contenido y localización

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Ejercicios, rutinas, evaluaciones y fuentes son datos con reglas de dosis, seguridad y
evidencia. No pueden hardcodearse en componentes, deben validarse en build y la app debe
poder mostrarlos en español, catalán e inglés.

## Decisión

- El contenido vive en `src/content/**` tipado por el dominio; `content-manifest.ts`
  agrega ejercicios, rutinas, evaluaciones y fuentes con una `version`.
- Localización con `LocalizedText` / `LocalizedList`: **`es` obligatorio** (fuente de
  verdad editorial) y `ca` / `en` opcionales con fallback a `es` mediante `localize()`.
- Las relaciones se expresan por **id**, no duplicando texto: `regressions` /
  `progressions` de un ejercicio y los `items` de una rutina referencian ejercicios.
- Los bloques de calentamiento genéricos (raise, shadowboxing, respiración) usan
  `RoutineItem` de tipo `label`, para no inflar la biblioteca con movimientos sueltos.
- `validateContent(manifest)` (en `src/content/validation.ts`) comprueba ids/slugs,
  referencias, prescripciones, duración, nombres/instrucciones en `es` y referencias a
  fuentes. El script `content:validate` rompe el build si hay errores:
  `build = tsc -b && tsx scripts/validate-content.ts && vite build`.
- Las fuentes bibliográficas **no se inventan**: el registro empieza vacío y el validador
  exige que cualquier `sourceId` referenciado exista.

## Consecuencias

- El contenido largo (resúmenes, instrucciones, cues) se autora en español y cae a `es`
  en catalán/inglés hasta una pasada editorial de traducción. Los **nombres** de
  ejercicios y rutinas ya están en los tres idiomas.
- Añadir o quitar ejercicios no toca ningún componente: la biblioteca los lee del
  manifiesto.
- Un id duplicado, una referencia rota o una prescripción incoherente fallan el build.
