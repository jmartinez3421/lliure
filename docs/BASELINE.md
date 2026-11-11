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
| Player | Implementado (registro exacto) | `features/player/usePlayer.ts`, `domain/session/log.ts` |
| Biblioteca / Rutinas | Implementado | `features/exercises`, `features/routines` |
| Respiración | Implementado (sin restaurar sesión activa) | `features/breathing` |
| Progreso / Evaluaciones | Implementado | `features/progress` |
| Recordatorios | Implementado (Android) | `infrastructure/notifications` |
| Restricciones | Implementado | `features/profile/RestrictionsSection.tsx`, `domain/profile/restrictions.ts` |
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

## Actualización — Fase 1 (2026-10-10)

Integridad del registro de sesión (ADR 0023). La tabla de arriba es la línea base de
Fase 0; estos son los valores tras la Fase 1.

- **Esquema Dexie:** v5 → **v6** (migración `006_session_integrity`, idempotente).
- **Tests:** 39 ficheros / **227 tests** (antes 38 / 205).
- **Cobertura (dominio+aplicación):** 91,27 % st · 81,91 % ramas · 93,99 % fn ·
  95,05 % ln.
- **Build:** 2427 módulos · vite 203 ms; `index-*.js` 504,91 kB (gzip 125,08).
  Aparece el aviso de chunk > 500 kB (no bloqueante; se abordará en rendimiento).
- **Módulos:** el Player pasa a «Implementado (registro exacto)»; el historial muestra
  sesiones parciales. Métricas y carga reciente usan el volumen realmente completado.

## Actualización — Fase 2 (2026-10-10)

Check-in de baja fricción y restricciones (ADR 0024).

- **Esquema Dexie:** v6 → **v7** (migración `007_restriction_strategy`, idempotente).
- **Tests:** 41 ficheros / **237 tests** (antes 39 / 227).
- **Cobertura (dominio+aplicación):** 91,79 % st · 82,68 % ramas · 95,02 % fn ·
  95,66 % ln.
- **Build:** 2428 módulos · vite ~204 ms.
- **Módulos:** Restricciones pasa a «Implementado» (CRUD con caducidad y estrategia);
  el check-in pasa a dos niveles y cablea `energy`/`recovery`/readiness regional; el
  motor aplica solo restricciones vigentes y modera con energía/recuperación bajas.

## Actualización — Fase 3 (2026-10-10)

Tema claro/oscuro/sistema, estados defensivos y claridad de Hoy (ADR 0025). Sin cambios de
esquema (el tema vive en `AppSettings.theme`, ya existente).

- **Tests:** 42 ficheros / **245 tests** (antes 41 / 237).
- **Cobertura (dominio+aplicación):** ~91,8 % st · ~82,7 % ramas · ~95 % fn · ~95,7 % ln.
- **Módulos:** Tema pasa a «Implementado» (dark/light/system + contraste AA por test);
  pantallas clave con esqueleto de carga (no `null` visible); Hoy con tarjeta compacta,
  contexto y acción primaria única.
- **Diferido:** navegación 6→5 pestañas, calendario semanal editable y vistas de biblioteca
  por objetivo (requieren prototipo y prueba de usabilidad).

## Actualización — Fase 4 (2026-10-10)

Higiene del catálogo (ADR 0026). Sin cambios de esquema (es contenido + validadores).

- **Tests:** 43 ficheros / **250 tests** (antes 42 / 245).
- **Cobertura (dominio+aplicación):** 91,79 % st · 82,68 % ramas · 95,02 % fn ·
  95,66 % ln (sin cambios: `src/content` queda fuera del alcance de cobertura).
- **Contenido:** 94/40/11; 6 duplicados documentados (`duplicateOf`); 0 errores de validación
  con las reglas nuevas (duplicados, ciclos, alias). Se corrigió un ciclo real
  (`soleus-stretch` ⇄ `gastrocnemius-stretch`).
- **Cobertura de metadatos** (en `docs/CATALOG.md`): capacidades/acciones/fases 54/94,
  complejidad 34/94, impacto 9/94, alternativas 0/94, media 0/94.
- **Documentación autogenerada:** `docs/CATALOG.md` (protegida por test contra la deriva).

## Actualización — Fase 5 (2026-10-10)

Motor de recomendación v2 (ADR 0027). Sin cambios de esquema.

- **Tests:** 44 ficheros / **262 tests** (antes 43 / 250).
- **Cobertura (dominio+aplicación):** 92,6 % st · 82,06 % ramas · 95,25 % fn · 96,34 % ln.
- **Motor:** política centralizada v3.0.0 (sin constantes dispersas); traza de scoring
  (`CandidateTrace`); señales de nivel, temporada y tolerancia histórica; composición
  ordenada por fase de sesión; duplicados documentados excluidos del pool; `planDay` y Hoy
  comparten `baselineCheckIn`. Golden e invariantes en
  `recommendation-invariants.test.ts`.
- **Pendiente:** traza visible en UI, property-based con `fast-check`, diversidad/ancillas
  y alternativas guiadas por objetivo.

## Actualización — Fase 6 (2026-10-10)

Planes de varias semanas (ADR 0028).

- **Esquema Dexie:** v7 → **v8** (migración `008_program_enrollment`, tabla `programs`).
- **Contenido:** v1.2.0 → **v1.3.0** (+5 programas).
- **Tests:** 45 ficheros / **271 tests** (antes 44 / 262).
- **Cobertura (dominio+aplicación):** 92 % st · 80,79 % ramas · 94,77 % fn · 96 % ln.
- **Módulos:** «Programas de varias semanas» Implementado (contenido + dominio puro +
  persistencia + UI `/programs`); export/import incluye `programEnrollments`.
- **Pendiente:** integrar el foco del programa en el motor de Hoy, evaluación intermedia/
  final, reprogramación de días y reglas de descarga.

## Actualización — Fase 7 (2026-10-10)

Evaluaciones y progreso útil (ADR 0029). Sin cambios de esquema.

- **Tests:** 45 ficheros / **275 tests** (antes 45 / 271).
- **Cobertura (dominio+aplicación):** 91,96 % st · 80,46 % ramas · 94,54 % fn ·
  95,76 % ln.
- **Progreso:** evaluaciones clasificadas por región/capacidad/deporte; tendencias **sin
  mezclar versiones**; planificado/ejecutado/tolerancia/utilidad separados; **insights**
  con datos justificativos; rango 7/30/90/todo con agregación semanal; historial paginado;
  CTA de evaluación inicial.
- **Pendiente:** anotaciones, evaluación intermedia/final del programa, exportar historial
  desde la UI y dashboard de 3 tarjetas.

## Actualización — Fase 8 (2026-10-10)

Adherencia, hábitos y recordatorios (ADR 0030).

- **Esquema Dexie:** v8 → **v9** (migración `009_weekly_goal`).
- **Tests:** 46 ficheros / **286 tests** (antes 45 / 275).
- **Cobertura (dominio+aplicación):** 92,12 % st · 80,58 % ramas · 94,75 % fn ·
  95,88 % ln.
- **Adherencia:** objetivo semanal flexible (sesiones/minutos), constancia compasiva,
  resumen con una acción y ajuste de duración; recordatorios con franja de silencio y
  categorías desactivables.
- **Pendiente:** snooze/«hoy no», intenciones de implementación, planes «mínimo viable» y
  no notificar tras cumplir el objetivo.

## Actualización — Fase 9 (2026-10-10)

Respiración integrada (ADR 0031).

- **Esquema Dexie:** v9 → **v10** (migración `010_active_breathing`, tabla `activeBreathing`).
- **Tests:** 46 ficheros / **287 tests** (antes 46 / 286).
- **Cobertura (dominio+aplicación):** 92,12 % st · 80,58 % ramas · 94,75 % fn ·
  95,88 % ln.
- **Respiración:** sesión activa restaurable tras background/cierre; aviso de parada
  (mareo/molestia/falta de aire); animación opcional.
- **Pendiente:** propósitos explícitos por preset, recordatorios propios de respiración,
  export/import desde la UI y ritmos personalizados.

## Actualización — Fase 10 (2026-10-10)

Gestión y portabilidad de datos (ADR 0032). Sin cambios de esquema (export schema 2).

- **Tests:** 46 ficheros / **290 tests** (antes 46 / 287).
- **Cobertura (dominio+aplicación):** 91,47 % st · 80,82 % ramas · 94,44 % fn ·
  95,13 % ln.
- **Datos:** pantalla `/data` (exportar JSON/CSV, previsualizar e importar con
  reemplazar/fusionar, borrar por categoría, reset total, uso/versión). El export incluye
  `reminders`; se valida antes de escribir; un archivo corrupto no modifica la base; fusionar
  dos veces no duplica. `toAppSettings` conserva todos los campos.
- **Pendiente:** fixtures de backup por versión (v1/v2) como archivos y validación por fila.

## Actualización — Fase 11 (2026-10-10)

Analítica local y observabilidad (ADR 0033).

- **Esquema Dexie:** v10 → **v11** (migración `011_analytics`, tabla `analyticsEvents`).
- **Tests:** 46 ficheros / **292 tests** (antes 46 / 290).
- **Cobertura (dominio+aplicación):** 91,54 % st · 81,01 % ramas · 94,5 % fn · 95,2 % ln.
- **Analítica:** `AnalyticsProvider` inyectable sin estado de módulo (consentimiento off por
  defecto); eventos saneados persistidos solo con consentimiento; vista local en `/data` con
  exportar/borrar; informe de diagnóstico sin datos personales. Sin proveedor, no-op.
- **Pendiente:** logging técnico con niveles/redacción y vista de evolución temporal.

## Actualización — Fase 12 (2026-10-10)

Accesibilidad, rendimiento y robustez (ADR 0034).

- **Esquema Dexie:** v11 → **v12** (migración `012_reduced_motion`).
- **Bundle inicial:** `index.js` 573,29 kB → **387,92 kB** (gzip **98,33 kB**); el aviso de
  chunk > 500 kB **desaparece** (code-splitting por ruta).
- **Tests:** 47 ficheros / **293 tests** (antes 46 / 292).
- **Cobertura (dominio+aplicación):** 91,62 % st · 81,12 % ramas · 94,5 % fn · 95,2 % ln.
- **A11y/robustez:** movimiento reducido persistido (además de `prefers-reduced-motion`);
  fallback de carga accesible; prueba con **1.500 sesiones** en IndexedDB.
- **Pendiente (dispositivo/CI):** axe en navegador real, TalkBack, LCP/INP y presupuestos de
  rendimiento, y pruebas en API Android mínima/reciente.

## Actualización — Iteraciones 1–4 (2026-11-11)

Modelo de rutina v2, rutinas curadas en el motor, metadata/evidencia y ampliación del catálogo. Sin cambios de esquema Dexie.

- **Versión:** app 1.1.0 · contenido **v1.5.0** · Dexie **v12**.
- **Tests:** 56 ficheros / **344 tests**.
- **Contenido:** 118 ejercicios / 45 rutinas / 11 evaluaciones / 8 programas.
- **Cobertura de metadata:** `capacities`, `phases`, `complexity` e `impact` 118/118;
  `actions` puede quedar vacío en drills sin acción dominante; `alternatives` 118/118.
- **Media:** 12 SVG animados propios reutilizados por 118 ejercicios (118/118).
- **Evidencia:** registro S1–S19 y `sourceId` en las evidencias `moderate`/`high`;
  `content:validate` avisa si falta.
- **Rutinas:** campos v2 (`goal`, `level`, `phase`, `deprecated`, `replacedBy`), detalle
  con resumen/material/seguridad/fases/evidencia y acción “adaptar plantilla”.
- **Nuevo comando:** `bun run content:report` (cobertura derivada, sin persistencia).
