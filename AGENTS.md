# AGENTS.md

**Lliure** — app de movilidad/estiramientos (Vite + React 19 + TypeScript) para CrossFit, kickboxing y MMA. Mobile-first, offline-first, Android vía Capacitor. Fase 1 (bootstrap) completada: shell, routing, i18n (es/ca/en), tests y plataforma Android montados; las páginas son marcadores hasta las siguientes fases.

## Commands

Package manager is **Bun** (only `bun.lock`; no npm/yarn/pnpm lockfile). Use `bun install`, `bun run <script>`, `bunx <bin>`.

- `bun run dev` — Vite dev server en `:3000` (0.0.0.0).
- `bun run build` — `tsc -b && vite build`; los errores de tipo rompen el build.
- `bun run typecheck` — solo tipos (`tsc -b`).
- `bun run lint` — oxlint (no ESLint); `bun run lint:fix` para autofix.
- `bun run format` / `bun run format:check` — Prettier.
- `bun run test` / `bun run test:watch` — Vitest (entorno happy-dom). Ver `docs/TESTING.md`.
- `bun run cap:sync` — build + `cap sync`; `bun run android:open|run|debug`.
- Cierra cada fase con lint + typecheck + test + build en verde. No avances con la base roja. Windows: usar `gradlew.bat` en `android:debug`.

## Architecture (reglas de dependencia)

- `src/domain` no conoce React, HeroUI, Capacitor ni persistencia. `src/application` depende solo de domain (casos de uso + puertos). `src/infrastructure` implementa puertos. `src/features` orquesta caso de uso + UI. No crear un cajón `utils` sin dominio.
- `src/content` se valida en build (Fase 2); prohibido hardcodear ejercicios en componentes.
- El dominio devuelve **claves i18n + parámetros**, nunca texto traducido.
- Detalle en `docs/ARCHITECTURE.md` y `docs/adr/`.

## Conventions

- Stack: React 19.3, Vite 8 (Rolldown, ESM-only), Tailwind v4 (`@tailwindcss/vite`, config CSS-first), HeroUI v3 (`@heroui/react` + `@heroui/styles`; **sin provider**, componentes compuestos y `onPress`, dark con `class`/`data-theme`), React Router v8 (paquete `react-router`; `RouterProvider` desde `react-router/dom`), i18next.
- Aliases `@/` → `src`, `$/` → `public`, disponibles tanto en Vite como en tsconfig `paths`.
- TS estricto: `verbatimModuleSyntax` (usa `import type`), `erasableSyntaxOnly` (sin `enum`/`namespace`/parameter properties), `noUnusedLocals`/`noUnusedParameters`. TypeScript 6: **no uses `baseUrl`** (deprecado); `paths` relativo (`./src/*`).
- Toda cadena visible pasa por `t('clave')`. Locales tipados contra `en` en `src/app/i18n/locales/`; una clave que falte o sobre rompe `tsc`.
- CSS: tokens HeroUI en `oklch`; usar utilidades semánticas (`bg-background`, `text-foreground`, `bg-surface`, `text-accent`). Mobile-first 360–430px, safe areas vía `--app-safe-*`, objetivos táctiles ≥44px.

## Notes

- `.codegraph/` es una DB local ignorada por git — no commitear.
- Fuente de verdad de producto/dominio: `context/guia-movilidad.md` (español). App educativa, no diagnóstica.
- Docs de ingeniería: `docs/AUDIT.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/adr/`.
- Capacitor: appId `app.lliure.movilidad`, `webDir: dist`, Android minSdk 24 / target 36. APK/AAB y calidad nativa se abordan en la Fase 10.
