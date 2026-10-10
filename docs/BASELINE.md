# Línea base (Fase 0)

Informe reproducible del estado del repositorio al inicio del roadmap de evolución.
Sirve para detectar regresiones y como referencia de rendimiento/tamaño.

- **Fecha:** 2026-10-10
- **Commit:** `bb62bc6` (rama `main`, árbol limpio)
- **Versión de la app:** 1.1.0 · **contenido:** v1.2.0 · **esquema Dexie:** v5
- **Comando reproducible:** `bun run baseline`

## Checks

| Check | Comando | Resultado | Tiempo |
| --- | --- | --- | --- |
| Typecheck | `bun run typecheck` (`tsc -b`) | ✅ 0 errores | 2,36 s |
| Lint | `bun run lint` (oxlint) | ✅ 0 issues | < 1 s |
| Formato | `bun run format:check` | ✅ todo formateado | < 1 s |
| Contenido | `bun run content:validate` | ✅ v1.2.0 · 94/40/11 · 0 err / 0 warn | ~1 s |
| Tests | `bun run test` | ✅ 38 ficheros / 205 tests (antes de Fase 0: 37/199) | 3,25 s |
| Cobertura | `bun run test:coverage` | ✅ 91,36 % st · 81,91 % ramas · 93,33 % fn · 94,59 % ln | 3,30 s |
| Build | `bun run build` | ✅ 2426 módulos · vite 209 ms | 3,98 s |

La cobertura se mide sobre `src/domain` + `src/application` (config de `vite.config.ts`).
No hay umbrales bloqueantes.

## Tamaño de bundle (producción)

| Asset | Bruto | gzip |
| --- | --- | --- |
| `index-*.js` | 499,62 kB | 123,49 kB |
| `index-*.css` | 448,48 kB | 43,40 kB |
| `vendor-react` | 311,77 kB | 98,31 kB |
| `vendor-motion` | 122,42 kB | 39,87 kB |
| `vendor-dexie` | 95,19 kB | 31,30 kB |
| `vendor-heroui` | 80,61 kB | 26,61 kB |
| `vendor-i18n` | 55,79 kB | 18,10 kB |

## Matriz de estado por módulo

| Módulo | Estado | Evidencia |
| --- | --- | --- |
| Dominio (motor, player, métricas, safety, breathing, sports) | Implementado | `src/domain/**` |
| Contenido (94/40/11) | Implementado (sin media) | `content:validate`, `media: []` ×94 |
| Persistencia Dexie v5 + migraciones | Implementado | `dexie/db.ts`, `persistence.test.ts` |
| Export/Import | Parcial (servicio sí, UI no) | `createRepositories.ts` |
| Onboarding / Perfil / Ajustes | Implementado | `features/onboarding`, `features/profile` |
| Hoy + recomendador | Implementado | `recommendation/engine.ts`, `features/today` |
| Planificador diario (`planDay`) | Parcial (sin consumidor en UI) | `planning/daily-plan.ts` |
| Player | Implementado (registro inexacto) | `features/player/usePlayer.ts` |
| Biblioteca / Rutinas | Implementado | `features/exercises`, `features/routines` |
| Respiración | Implementado (sin restaurar sesión activa) | `features/breathing` |
| Progreso / Evaluaciones | Implementado | `features/progress` |
| Recordatorios | Implementado (Android) | `infrastructure/notifications` |
| Restricciones | Parcial (leídas, no editables) | `features/today/TodayPage.tsx` |
| Analítica local | Parcial (en memoria, sin vista) | `infrastructure/analytics` |
| Tema dark/light/system | Parcial (dark efectivo) | `app/providers/ThemeProvider.tsx` |
| Multimedia de ejercicios | Pendiente | — |
| Gestión de datos (UI) | Pendiente | — |
| E2E | Pendiente (decisión: Vitest Browser Mode) | — |

## Correcciones al documento maestro

El análisis inicial (`documento-maestro-app.md`) es válido; estas son desviaciones menores ya
corregidas o documentadas:

1. Cobertura real mayor que la citada: 91,36 / 81,91 / 93,33 / 94,59 (no ~86/90/76).
2. Nº de ficheros de test: **37** (+ `setup.ts`).
3. `context/` estaba en `.gitignore`; se ha **versionado** la guía de producto.
4. Deriva documental corregida en `AGENTS.md`, `README.md`, `CHANGELOG.md` y `docs/TESTING.md`.
5. `.gitignore` referenciaba un `scripts/generate-gallery.ts` inexistente (entrada retirada).

## Decisiones de Fase 0

- **E2E:** se usará **Vitest Browser Mode** (no Playwright), reutilizando el runner actual.
  Implementación diferida; por ahora no hay script `test:e2e`.
- **Fixtures:** `src/tests/fixtures/` (solo tests, deterministas, anonimizados).
- **Guía de producto:** `context/guia-movilidad.md` pasa a versionarse.
