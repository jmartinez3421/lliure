# AGENTS.md

**Lliure 1.1.0** — app de movilidad/estiramientos **multideporte** (Vite + React 19 + TypeScript) para fuerza, resistencia, equipo, raqueta, combate, montaña y más. Mobile-first, offline-first, Android vía Capacitor. MVP completo (Fases 0–13): shell + i18n (es/ca/en), dominio tipado `strict`, contenido validado (**94 ejercicios, 40 rutinas, 11 evaluaciones**), persistencia Dexie **v12** con export/import, onboarding, recomendador determinista multideporte, reproductor con sesión activa restaurable y registro de ejecución real, biblioteca/rutinas con constructor, respiración guiada, progreso con métricas derivadas, recordatorios locales, calidad nativa (APK/AAB) y endurecimiento (axe, cobertura, lenguaje).

## Commands

Package manager is **Bun** (only `bun.lock`; no npm/yarn/pnpm lockfile). Use `bun install`, `bun run <script>`, `bunx <bin>`.

- `bun run dev` — Vite dev server en `:3000` (0.0.0.0).
- `bun run build` — `tsc -b && tsx scripts/validate-content.ts && vite build`; los errores de tipo o de contenido rompen el build.
- `bun run typecheck` — solo tipos (`tsc -b`).
- `bun run lint` — oxlint (no ESLint); `bun run lint:fix` para autofix.
- `bun run format` / `bun run format:check` — Prettier.
- `bun run test` / `bun run test:watch` — Vitest (entorno happy-dom). Ver `docs/TESTING.md`.
- `bun run content:validate` — valida `src/content/**`; rompe el build si hay errores.
- `bun run cap:sync` — build + `cap sync`; `bun run android:open|run|debug|release|clean`; `bun run assets:generate` regenera iconos/splash Android. Los scripts `android:*` resuelven JDK 21 solos (`scripts/android.ts`); no hace falta `JAVA_HOME`.
- Cierra cada fase con lint + typecheck + test + build en verde. No avances con la base roja.

## Architecture (reglas de dependencia)

- `src/domain` no conoce React, HeroUI, Capacitor ni persistencia. `src/application` depende solo de domain (casos de uso + puertos). `src/infrastructure` implementa puertos. `src/features` orquesta caso de uso + UI. No crear un cajón `utils` sin dominio.
- `src/content` se valida en build (`content:validate`); prohibido hardcodear ejercicios en componentes. Modelo y reglas en `docs/CONTENT_GUIDE.md` y ADR 0009: el contenido exige `es`/`ca`/`en` (el validador lo comprueba), relaciones por id y bloques genéricos como items `label`.
- **Persistencia (ADR 0010)**: los datos de usuario pasan por puertos en `src/application/ports`; el adaptador Dexie vive en `src/infrastructure/persistence`. El dominio no conoce IndexedDB y `localStorage` está prohibido para sesiones/evaluaciones. Nuevas tablas = nueva versión Dexie + subir `SCHEMA_VERSION`.
- **Montaje de persistencia (ADR 0011)**: `PersistenceProvider` (en `src/app/providers`) monta los repos y es tolerante a la ausencia de IndexedDB; usa `useRepositories()` (estricto) o `useRepositoriesOrNull()`/`useProfile()` (tolerante). El onboarding tiene su lógica pura en `src/features/onboarding/model.ts`; testéala ahí y no desde la UI.
- El dominio devuelve **claves i18n + parámetros**, nunca texto traducido.
- **Motor de recomendación (ADR 0012)**: función pura en `src/domain/recommendation/engine.ts` con catálogo inyectado y políticas versionadas; devuelve motivos/exclusiones como claves i18n. No importes `content` desde el dominio.
- **Reproductor (ADR 0013)**: máquina pura en `src/domain/session/player.ts` con tiempo por **timestamps** (nunca decrementos acumulativos); la sesión activa se persiste en la tabla `activeSessions` (esquema v2) tras el puerto `ActiveSessionStore`; mientras hay sesión activa mantiene la pantalla encendida (`useKeepAwake`).
- **Integridad del registro (ADR 0023)**: la máquina acumula `StepRecord[]` y `buildSessionLog` (`src/domain/session/log.ts`, puro) deriva los items ejecutados (`completed`/`partial`/`skipped`/`substituted`). Métricas y carga reciente usan el volumen **realmente completado**; migración Dexie **v6** (`006_session_integrity`) marca los logs previos como `legacy-assumed`.
- **Check-in y restricciones (ADR 0024)**: check-in en dos niveles (rápido + ampliado opcional) que cablea `energy`/`recovery`/`stiffnessByRegion`/`sorenessByRegion`; restricciones temporales por zona (`Restriction.strategy` `avoid`/`reduce`, con caducidad) en Perfil; el motor aplica solo las vigentes y modera con energía/recuperación bajas; mapa corporal accesible (`src/components/ui/BodyMap.tsx`). Migración Dexie **v7**.
- **UI y tema (ADR 0025)**: tema `dark`/`light`/`system` (tokens en `src/styles/lliure-theme.css`, control en Ajustes, contraste AA verificado por `theme-contrast.test.ts`); estados de carga con `Skeleton`/`PageSkeleton` (no `null` visible); Hoy con tarjeta compacta, contexto «Adaptado por» y **una sola acción primaria**.
- **Higiene del catálogo (ADR 0026)**: duplicados documentados con `Exercise.duplicateOf` (ocultos en la biblioteca, resolubles por id/slug); `content:validate` incluye validadores de grafo (duplicados sin marcar, ciclos de progresión, colisión de alias); `docs/CATALOG.md` se autogenera con `bun run content:docs` y un test evita la deriva.
- **Motor de recomendación v2 (ADR 0027)**: política centralizada **v3.0.0** (sin constantes dispersas); traza de scoring `CandidateTrace`; señales de nivel, temporada y **tolerancia histórica** (saltos recurrentes); items ordenados por **fase de sesión**; duplicados documentados excluidos; `planDay` y Hoy comparten `baselineCheckIn`. Golden e invariantes en `recommendation-invariants.test.ts`. Señal de **complemento**: `focusRegions` (foco del programa activo) modera esas regiones para que la rutina diaria cubra el resto del cuerpo; `regionsForGoal` vive en `recommendation/goal-regions.ts`. Sensibilidad: la **rigidez general** prioriza movilidad y la fatiga modera desde el nivel 4 (seguridad v1.1.0); `diffRecommendations` (`recommendation/diff.ts`) describe los cambios respecto al cálculo anterior (visibles bajo demanda en Hoy).
- **Programas de varias semanas (ADR 0028)**: contenido `TrainingProgram` (`src/content/programs`, referencia rutinas por id) + dominio puro (`src/domain/program`, progreso recalculado desde sesiones realizadas); `ProgramEnrollment` en la tabla `programs` (esquema Dexie **v8**) tras `ProgramRepository`; UI `/programs` (inscribir/pausar/reanudar/salir sin perder datos). Incluido en export/import. El **programa activo se muestra también en Hoy** (semana/foco + siguiente rutina a un toque).
- **Biblioteca y rutinas (ADR 0014)**: favoritos con `useFavorites`; plantillas (content) + rutinas propias (`CustomRoutine` en Dexie). La ejecución reutiliza `useStartSession()`/`buildPlayerPlan` y el formato de dosis `formatPrescription` (`src/lib/prescription.ts`), y la duración `estimateRoutineMinutes`: **no dupliques** esa lógica.
- **Progreso (ADR 0015, 0029)**: las métricas son **derivadas y puras** (`src/domain/progress/metrics.ts`); **no persistir** métricas derivadas, se calculan desde los datos crudos para que editar/borrar recalcule. `nowIso()` (`src/lib/time.ts`) evita `new Date()` en render. Se separan planificado/ejecutado/tolerancia/utilidad; `assessmentTrends` **no mezcla versiones** de protocolo; `progressInsights` genera observaciones descriptivas con sus datos; evaluaciones clasificadas por región/capacidad/deporte.
- **Recordatorios (ADR 0016, 0030)**: puerto `NotificationScheduler` + `@capacitor/local-notifications` (web = no-op). La planificación es pura (`src/domain/profile/reminders.ts`) con **franja de silencio** y **categorías desactivables**; `reconcileReminders` cancela y reprograma y **nunca lanza**; el permiso se pide solo al activar. Persistidos en la tabla `reminders` (esquema v3).
- **Adherencia (ADR 0030)**: objetivo semanal flexible (`AppSettings.weeklyGoal`); dominio puro en `src/domain/profile/goals.ts` (`weeklyGoalProgress`, `activityStreak` compasiva, `weeklySummary`, `suggestDurationAdjustment`). Migración Dexie **v9**.
- **Respiración integrada (ADR 0031)**: sesión activa restaurable (`PersistedBreathing` + `ActiveBreathingStore`, tabla `activeBreathing`, esquema Dexie **v10**); aviso de parada; animación opcional. `restore` del player acepta un snapshot estructural.
- **Gestión de datos (ADR 0032)**: pantalla `/data` (exportar JSON/CSV, previsualizar e importar con **reemplazar/fusionar**, borrar por categoría, reset total). El export incluye `reminders` (excluye `activeSessions`/`activeBreathing`/`meta`); `validateImportBundle` valida **antes** de escribir (un archivo corrupto no toca la base) e importar en `merge` dos veces no duplica.
- **Analítica local (ADR 0033)**: `AnalyticsProvider` inyectable sin estado de módulo (consentimiento **off por defecto**); eventos saneados en `analyticsEvents` (esquema Dexie **v11**) solo con consentimiento; `useAnalytics` lee del contexto (no-op sin proveedor); vista y export/borrado en `/data`; informe de diagnóstico sin datos personales.
- **Rendimiento y robustez (ADR 0034)**: **code-splitting por ruta** (`React.lazy` + `Suspense`); movimiento reducido persistido (`AppSettings.reducedMotion`, esquema Dexie **v12**) además de `prefers-reduced-motion`; bundle inicial por debajo de 500 kB.
- **Nativo (ADR 0017)**: `NativeShell` gestiona splash/status/atrás; háptica con `@capacitor/haptics`; pantalla encendida durante el entreno con `@capacitor-community/keep-awake` (nativo + Screen Wake Lock en web). **Gradle exige JDK 21** (con JDK 17 el build falla). Comandos y firma en `docs/RELEASE_ANDROID.md`.
- **Endurecimiento (ADR 0018)**: accesibilidad con axe (`src/tests/a11y.test.tsx`); usa `SectionTitle` (renderiza `<h2>`) en lugar de `Card.Title` (que usa `<h3>`) para no romper el orden de encabezados. El validador de contenido rechaza `BANNED_PHRASES` (lenguaje prohibido). Cobertura: `bun run test:coverage` (dominio/aplicación).
- Detalle en `docs/ARCHITECTURE.md` y `docs/adr/`.

## Conventions

- Stack: React 19.3, Vite 8 (Rolldown, ESM-only), Tailwind v4 (`@tailwindcss/vite`, config CSS-first), HeroUI v3 (`@heroui/react` + `@heroui/styles`; **sin provider**, componentes compuestos y `onPress`, dark con `class`/`data-theme`), React Router v8 (paquete `react-router`; `RouterProvider` desde `react-router/dom`), i18next.
- Aliases `@/` → `src`, `$/` → `public`, disponibles tanto en Vite como en tsconfig `paths`.
- TS estricto (`strict`): `verbatimModuleSyntax` (usa `import type`), `erasableSyntaxOnly` (sin `enum`/`namespace`/parameter properties), `noUnusedLocals`/`noUnusedParameters`. TypeScript 6: **no uses `baseUrl`** (deprecado); `paths` relativo (`./src/*`).
- Toda cadena visible pasa por `t('clave')`. Locales tipados contra `en` en `src/app/i18n/locales/`; una clave que falte o sobre rompe `tsc`.
- CSS: tokens HeroUI en `oklch`; usar utilidades semánticas (`bg-background`, `text-foreground`, `bg-surface`, `text-muted`, `bg-accent`, `text-accent-foreground`, `border-border`, `border-field-border`). Mobile-first 360–430px, safe areas vía `--app-safe-*`, objetivos táctiles ≥44px.
- Inputs numéricos: usa `NumberInput` (`src/components/ui/NumberInput.tsx`), no `<input type="number">` con `value={numero}` (no deja vaciar el campo).
- Marca (**dark por defecto; soporta claro y sistema**, `docs/BRAND.md`): sobrescribe tokens HeroUI v3 en `src/styles/globals.css` (sin `!important`); acento = menta `--accent`, secundario editorial = `brand-secondary` (lavanda, `@theme inline`). No añadas hex en componentes ni inventes un `HeroUIProvider` (v3 no lo necesita). `danger`=detener, `warning`=modificar, `success`=completado; nunca solo color.

## Notes

- `.codegraph/` es una DB local ignorada por git — no commitear.
- Fuente de verdad de producto/dominio: `context/guia-movilidad.md` (español). App educativa, no diagnóstica.
- Docs de ingeniería: `docs/AUDIT.md`, `docs/ARCHITECTURE.md`, `docs/BRAND.md`, `docs/CONTENT_GUIDE.md`, `docs/RELEASE_ANDROID.md`, `docs/TESTING.md`, `docs/adr/`.
- Capacitor: appId `app.lliure.movilidad`, `webDir: dist`, Android minSdk 24 / target 36. APK/AAB y calidad nativa se abordan en la Fase 10.
