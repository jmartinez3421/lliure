# AGENTS.md

**Lliure** — app de movilidad/estiramientos (Vite + React 19 + TypeScript) para CrossFit, kickboxing y MMA. Mobile-first, offline-first, Android vía Capacitor. Fases 0–6 completadas: shell + i18n (es/ca/en), dominio tipado `strict`, contenido validado (21 ejercicios, 8 rutinas, 9 evaluaciones), persistencia Dexie con export/import, onboarding, recomendador determinista y reproductor con sesión activa restaurable. El resto de páginas son marcadores.

## Commands

Package manager is **Bun** (only `bun.lock`; no npm/yarn/pnpm lockfile). Use `bun install`, `bun run <script>`, `bunx <bin>`.

- `bun run dev` — Vite dev server en `:3000` (0.0.0.0).
- `bun run build` — `tsc -b && tsx scripts/validate-content.ts && vite build`; los errores de tipo o de contenido rompen el build.
- `bun run typecheck` — solo tipos (`tsc -b`).
- `bun run lint` — oxlint (no ESLint); `bun run lint:fix` para autofix.
- `bun run format` / `bun run format:check` — Prettier.
- `bun run test` / `bun run test:watch` — Vitest (entorno happy-dom). Ver `docs/TESTING.md`.
- `bun run content:validate` — valida `src/content/**`; rompe el build si hay errores.
- `bun run cap:sync` — build + `cap sync`; `bun run android:open|run|debug`.
- Cierra cada fase con lint + typecheck + test + build en verde. No avances con la base roja. Windows: usar `gradlew.bat` en `android:debug`.

## Architecture (reglas de dependencia)

- `src/domain` no conoce React, HeroUI, Capacitor ni persistencia. `src/application` depende solo de domain (casos de uso + puertos). `src/infrastructure` implementa puertos. `src/features` orquesta caso de uso + UI. No crear un cajón `utils` sin dominio.
- `src/content` se valida en build (`content:validate`); prohibido hardcodear ejercicios en componentes. Modelo y reglas en `docs/CONTENT_GUIDE.md` y ADR 0009: `LocalizedText` con `es` obligatorio y `ca`/`en` con fallback; relaciones por id; bloques genéricos como items `label`.
- **Persistencia (ADR 0010)**: los datos de usuario pasan por puertos en `src/application/ports`; el adaptador Dexie vive en `src/infrastructure/persistence`. El dominio no conoce IndexedDB y `localStorage` está prohibido para sesiones/evaluaciones. Nuevas tablas = nueva versión Dexie + subir `SCHEMA_VERSION`.
- **Montaje de persistencia (ADR 0011)**: `PersistenceProvider` (en `src/app/providers`) monta los repos y es tolerante a la ausencia de IndexedDB; usa `useRepositories()` (estricto) o `useRepositoriesOrNull()`/`useProfile()` (tolerante). El onboarding tiene su lógica pura en `src/features/onboarding/model.ts`; testéala ahí y no desde la UI.
- El dominio devuelve **claves i18n + parámetros**, nunca texto traducido.
- **Motor de recomendación (ADR 0012)**: función pura en `src/domain/recommendation/engine.ts` con catálogo inyectado y políticas versionadas; devuelve motivos/exclusiones como claves i18n. No importes `content` desde el dominio.
- **Reproductor (ADR 0013)**: máquina pura en `src/domain/session/player.ts` con tiempo por **timestamps** (nunca decrementos acumulativos); la sesión activa se persiste en la tabla `activeSessions` (esquema v2) tras el puerto `ActiveSessionStore`.
- Detalle en `docs/ARCHITECTURE.md` y `docs/adr/`.

## Conventions

- Stack: React 19.3, Vite 8 (Rolldown, ESM-only), Tailwind v4 (`@tailwindcss/vite`, config CSS-first), HeroUI v3 (`@heroui/react` + `@heroui/styles`; **sin provider**, componentes compuestos y `onPress`, dark con `class`/`data-theme`), React Router v8 (paquete `react-router`; `RouterProvider` desde `react-router/dom`), i18next.
- Aliases `@/` → `src`, `$/` → `public`, disponibles tanto en Vite como en tsconfig `paths`.
- TS estricto (`strict`): `verbatimModuleSyntax` (usa `import type`), `erasableSyntaxOnly` (sin `enum`/`namespace`/parameter properties), `noUnusedLocals`/`noUnusedParameters`. TypeScript 6: **no uses `baseUrl`** (deprecado); `paths` relativo (`./src/*`).
- Toda cadena visible pasa por `t('clave')`. Locales tipados contra `en` en `src/app/i18n/locales/`; una clave que falte o sobre rompe `tsc`.
- CSS: tokens HeroUI en `oklch`; usar utilidades semánticas (`bg-background`, `text-foreground`, `bg-surface`, `text-accent`). Mobile-first 360–430px, safe areas vía `--app-safe-*`, objetivos táctiles ≥44px.

## Notes

- `.codegraph/` es una DB local ignorada por git — no commitear.
- Fuente de verdad de producto/dominio: `context/guia-movilidad.md` (español). App educativa, no diagnóstica.
- Docs de ingeniería: `docs/AUDIT.md`, `docs/ARCHITECTURE.md`, `docs/CONTENT_GUIDE.md`, `docs/TESTING.md`, `docs/adr/`.
- Capacitor: appId `app.lliure.movilidad`, `webDir: dist`, Android minSdk 24 / target 36. APK/AAB y calidad nativa se abordan en la Fase 10.
