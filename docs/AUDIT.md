# Fase 0 — Auditoría

Fecha: 2026-10-09. Todas las versiones se verificaron en fuentes oficiales el mismo día;
ninguna se tomó de memoria.

## Estado actual del repositorio

- Base en **verde**: `tsc -b` → 0, `oxlint` → 0, `vite build` → 0.
- Scaffold Vite + React 19 + TS sin lógica de aplicación (`src/App.tsx` es el demo).
- Gestor: **Bun** (`bun.lock`, Bun 1.4.2). Linter: **oxlint** (`oxlint ^1.81.0`).
- TypeScript `~6.0.2` con `strict` de facto (proyectos `tsconfig.app.json` /
  `tsconfig.node.json`).
- Entorno: Node 24.15.0 (vía nvm), Bun 1.4.2. No es repositorio git todavía.
- `.codegraph/` es una DB local ignorada por git.

## Versiones verificadas (2026-10-09)

| Componente    | Última verificada            | En repo      | Notas |
| ------------- | ---------------------------- | ------------ | ----- |
| React         | 19.3.0 (2026-09-09)          | ^19.2.8      | bump a ^19.3 |
| Vite          | 8.x (stable 8.2.2; rama 8.3) | ^8.3.0       | Rolldown, ESM-only |
| TypeScript    | en repo ~6.0.2               | ~6.0.2       | `strict`, `erasableSyntaxOnly` |
| Tailwind CSS  | v4.3                         | —            | plugin `@tailwindcss/vite` |
| HeroUI        | v3.2.6 (v3.0.0 mar-2026)     | —            | `@heroui/react` + `@heroui/styles` |
| Capacitor     | 8.5.1 (v8 el 2025-12-08)     | —            | Android `minSdk` 24, SDK 36 |
| React Router  | 8.4.0 (v8.0 el 2026-06-17)   | —            | paquete `react-router` |
| Vitest        | 5.0.2 (2026-09)              | —            | evitar 4.0.0–4.1.7 (CVE) |
| Playwright    | 1.63.0 (2026-09-04)          | —            | E2E |
| Dexie         | v4                           | —            | persistencia IndexedDB |
| oxlint        | ^1.81.0                      | ^1.81.0      | linter |
| Bun           | 1.4.2                        | bun.lock     | runner |

## Supuestos

- Un solo usuario, **local-first**, sin backend, cuentas, sync, IA, pagos ni analítica.
- **Android es el único destino nativo del MVP**; iOS queda fuera.
- Contenido e interfaz en **español** en el MVP.
- Node 22+ disponible (el entorno tiene Node 24) para el CLI de Capacitor.
- Los datos personales no salen del dispositivo; export/import en JSON local.
- El contenido clínico/educativo se revisa editorialmente; nada de afirmaciones de
  diagnóstico o prevención garantizada.

## Decisiones (ver `docs/adr/`)

1. Gestor de paquetes: **Bun** (ADR 0001).
2. Linter/formato: **oxlint + Prettier** (ADR 0002).
3. Stack SPA: **React 19.3 + Vite 8 + Tailwind v4 + HeroUI v3 + Capacitor 8**
   (ADR 0003).
4. Persistencia: **Dexie** tras puertos (ADR 0004).
5. Routing: **React Router v8** (ADR 0005).
6. Estado: local + reducer/máquina para el player, repo como única escritura (ADR 0006).
7. Contenido: **datos versionados validados en build** (ADR 0007).

## Alcance

**MVP (dentro):** onboarding deportivo; check-in (<20 s); biblioteca con búsqueda/filtros;
las 8 rutinas de la guía; motor determinista y explicable; reproductor completo; historial,
evaluaciones y métricas; plan semanal editable, favoritos y rutinas propias; recordatorios
locales opcionales; export/import local; tema oscuro; accesibilidad; offline; Android.

**Fuera del MVP:** cuentas, sync, comunidad, IA generativa, visión, wearables, CDN de
vídeo, diagnóstico y rehabilitación.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
| ------ | ------- | ---------- |
| HeroUI v3 solo documenta instalación Next.js/PostCSS; no hay guía Vite verificada | Bloquea la UI | Validar en Fase 1 con `@tailwindcss/vite`; plan B: plugin PostCSS o `@source` explícito |
| React Router v8 sobre WebView/`file://` en Capacitor | Navegación rota en Android | Probarlo temprano; usar hash history o fallback SPA |
| Vite 8 ESM-only + Rolldown: plugins de terceros | Rompe build/dev | Inventariar compatibilidad antes de instalar |
| Vitest 4.0.0–4.1.7 con CVE-2026-53633 (RCE en Browser Mode) | Seguridad | Fijar `vitest@>=4.1.8` o `5.x` |
| Capacitor 8 exige Android Studio Otter 2025.2.1+, AGP 8.13, Gradle 8.14.3, SDK 36 | Fase nativa bloqueada | Comprobar el entorno antes de Fase 10 |
| Timers en background del WebView Android se estrangulan | Sesión corrupta/incoherente | Temporizador por timestamps + notificaciones locales |
| Persistencia IndexedDB + migraciones + export/import | Pérdida de datos | Tests de upgrade/rollback y restauración en Fase 3 |
| Lenguaje clínico indebido | Riesgo ético/legal | Guía editorial (`docs/SAFETY.md` en Fase posterior) y revisión de contenido |

## Plan de commits (convencionales)

- **Fase 0** `docs:` auditoría, arquitectura y ADRs.
- **Fase 1** `chore:` toolchain (Tailwind, HeroUI, Router, Vitest, Prettier, tsx);
  `feat(app):` shell oscuro + navegación + error boundary; `chore(capacitor):` Android.
- **Fase 2** `feat(domain):` tipos y value objects; `feat(content):` 15–20 ejercicios y
  8 rutinas; `chore(content):` `content:validate` + tests.
- **Fase 3** `feat(persistence):` puertos + Dexie + migraciones + seed + export/import.
- **Fase 4** `feat(onboarding):` wizard + plan inicial.
- **Fase 5** `feat(recommendation):` motor + política + tests tabulares/property-based.
- **Fase 6** `feat(player):` máquina + timer + lados/sustituciones + restauración.
- **Fase 7** `feat(routines):` biblioteca, favoritos y constructor.
- **Fase 8** `feat(progress):` adherencia, evaluaciones y tendencias.
- **Fase 9** `feat(notifications):` recordatorios locales + permisos.
- **Fase 10** `chore(android):` iconos/splash/status, back, offline, APK/AAB.
- **Fase 11** `chore(quality):` axe/TalkBack, cobertura, limpieza, changelog 1.0.0.

## Próximo paso

Fase 1 — Bootstrap: instalar y validar Tailwind v4 + HeroUI v3 sobre Vite (riesgo nº 1),
fijar Vitest, montar shell oscuro accesible con React Router y añadir Capacitor Android.
