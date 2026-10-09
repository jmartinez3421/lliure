# Guía de contenido

Todo el contenido declarativo vive en `src/content/**` y se valida en build. **Nunca**
hardcodees ejercicios, rutinas o evaluaciones dentro de un componente.

## Estructura

```text
src/content/
  exercises/{ankle,hip,thoracic,shoulder,wrist,neck,knee}.ts   # Exercise[]
  exercises/index.ts           # agrega y exporta exercisesById
  routines/routines.ts         # RoutineTemplate[] (8)
  assessments/assessments.ts   # AssessmentProtocol[] (9)
  sources/sources.ts           # Source[] (registro de fuentes)
  content-manifest.ts          # ContentManifest (agrega todo + version)
  validation.ts                # validateContent(manifest)
```

## Comandos

```bash
bun run content:validate   # valida el manifiesto; sale con código 1 si hay errores
bun run build              # tsc -b && content:validate && vite build
```

Contenido inválido **rompe el build**.

## Localización

`LocalizedText` / `LocalizedList` (en `src/domain/shared/localized.ts`):

```ts
{ es: 'Rodilla a la pared', ca: 'Genoll a la paret', en: 'Knee-to-wall' }
```

- `es` es **obligatorio** (fuente de verdad).
- `ca` y `en` son opcionales; si faltan, `localize()` cae a `es`.
- Los nombres de ejercicios y rutinas se mantienen en los tres idiomas.

## Añadir un ejercicio

1. Añade un objeto `Exercise` en el archivo de su región.
2. Rellena como mínimo: `id`, `slug`, `version`, `name.es`, `summary`, `regions`,
   `movements`, `methods`, `goals`, `sports`, `timing`, `equipment`, `instructions.es`,
   `cues.es`, `commonMistakes.es`, `stopSignals.es`, `defaultPrescription`, `evidence`.
3. `regressions` y `progressions` son **ids** de otros ejercicios (deben existir).
4. Ejecuta `bun run content:validate`.

## Añadir una rutina

- Usa `RoutineTemplate` con `items` de dos formas:
  - `{ kind: 'exercise', exerciseId, prescription }` — referencia a la biblioteca.
  - `{ kind: 'label', label }` — bloque genérico de calentamiento (raise, respiración…).
- `estimatedMinutes` debe ser coherente con la suma de prescripciones (el validador avisa
  si se desborda).

## Reglas de seguridad y lenguaje

- No afirmes diagnóstico, rehabilitación ni prevención garantizada.
- Usa «puede ayudar» cuando la evidencia sea indirecta.
- Cada ejercicio incluye `stopSignals` (cuándo parar) y `evidence` (`EvidenceLevel`).
- No inventes fuentes: si citas una, regístrala antes en `sources/sources.ts`.
