# ADR 0001 — Gestor de paquetes: Bun

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El repositorio ya contiene `bun.lock` y Bun 1.4.2 está instalado. El prompt maestro
proponía scripts con `npm`/`npx`, pero no existía ningún lockfile de npm/yarn/pnpm.
Mantener dos gestores generaría lockfiles divergentes y fricción en CI.

## Decisión

Usar **Bun** como único gestor y runner. Todos los scripts se adaptan a `bun`/`bunx`.
No se versiona `package-lock.json`, `yarn.lock` ni `pnpm-lock.yaml`.

## Consecuencias

- Scripts: `bun run dev`, `bun run build`, `bunx cap sync`, etc.
- Capacitor 8 exige Node >= 22 para su CLI; Bun solo ejecuta los scripts npm, el CLI
  resuelve el runtime de Node instalado.
- La documentación para Windows debe traducir `npm run`/`npx` a `bun run`/`bunx`.
