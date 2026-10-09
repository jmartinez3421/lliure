# ADR 0007 — Contenido como datos versionados validados en build

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Ejercicios, rutinas, evaluaciones y fuentes son datos con reglas de dosis, seguridad y
nivel de evidencia. Hardcodearlos en componentes impide validarlos y versionarlos.

## Decisión

Contenido declarativo en `src/content/**` con `content-manifest.ts`. Un script
`content:validate` comprueba IDs/slugs, referencias cruzadas, dosis, ciclos de progresión,
banderas de seguridad, evidencia, media y duración. **Contenido inválido rompe el build.**

## Consecuencias

- `bun run content:validate` forma parte del build y de la verificación previa a commit.
- `ContentVersion` versiona el paquete de contenido.
- Los componentes no contienen ejercicios literales bajo ninguna circunstancia.
