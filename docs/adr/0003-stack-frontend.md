# ADR 0003 — Stack de frontend

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Se necesita una SPA mobile-first, offline-first, empaquetable como app Android.
Versiones verificadas el 2026-10-09 (fuente: releases oficiales): React 19.3.0,
Vite 8 (Rolldown), Tailwind CSS v4.3, HeroUI v3.2.6, Capacitor 8.5.1.

## Decisión

- **React 19.3** (bump desde 19.2.8 del scaffold).
- **Vite 8** (Rolldown, ESM-only, Node 20.19+/22.12+).
- **Tailwind CSS v4** vía plugin `@tailwindcss/vite` (config CSS-first con `@theme`).
- **HeroUI v3**: paquetes `@heroui/react`, `@heroui/styles`, `tailwind-variants`.
  Sin provider; componentes compuestos; tema oscuro con `class="dark"` y
  `data-theme="dark"`; tokens en `oklch`.
- **Capacitor 8** para Android (`compileSdk`/`targetSdk` 36, `minSdk` 24).

## Consecuencias y riesgos

- La skill oficial de HeroUI v3 solo documenta instalación con Next.js/PostCSS. La
  integración con **Vite + `@tailwindcss/vite` debe validarse en Fase 1**; no hay
  soporte oficial verificado de Vite en la documentación.
- HeroUI v3 rompe con v2: ignorar cualquier patrón `HeroUIProvider`, `framer-motion`,
  `@heroui/theme` o props planos tipo `<Card title=... />`.
- Vite 8 es ESM-only y usa Rolldown; revisar compatibilidad de plugins de terceros.
- Capacitor 8 exige Android Studio Otter 2025.2.1+, AGP 8.13 y Gradle 8.14.3; en iOS,
  Xcode 26 y deployment target 15.0 (iOS fuera del alcance del MVP).
- Capacitor 8 introduce edge-to-edge y la API `SystemBars`; `@capacitor/status-bar` solo
  por compatibilidad.
