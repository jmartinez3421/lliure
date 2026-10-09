# ADR 0002 — Linter y formateador: oxlint + Prettier

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El scaffold usa oxlint (`.oxlintrc.json`) y no tiene linter alterno. El prompt pedía
`eslint .`. Riesgos verificados el 2026-10-09: **ESLint 9 entró en EOL el 2026-08-06**;
la rama vigente es ESLint 10 (flat config obligatoria). Adoptar ESLint suponía migrar
de cero y añadir `@eslint/js` + `typescript-eslint`.

## Decisión

Mantener **oxlint** como linter y añadir **Prettier** para formato. Oxlint ya viene
integrado en la toolchain Vite 8/Oxc y cubre TS/React con reglas de hooks.

## Consecuencias

- `bun run lint` = `oxlint`; `bun run format` = `prettier --write .`.
- El tipado estricto se garantiza con `tsc -b` (`strict`), no con lint type-aware.
- Si en el futuro se necesita lint type-aware, evaluar `oxlint-tsgolint` antes que
  migrar a ESLint.
