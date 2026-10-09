# Arquitectura

## Capas y reglas de dependencia

```text
domain          ←  no conoce React, HeroUI, Capacitor ni persistencia
application     ←  depende solo de domain (casos de uso + puertos)
infrastructure  ←  implementa los puertos (Dexie, Capacitor, notificaciones, …)
features        ←  orquesta casos de uso + UI (React / HeroUI)
content         ←  datos declarativos, validados en build
components      ←  UI reutilizable sin lógica de dominio
```

La dirección de dependencias es `domain ← application ← {infrastructure, features}`.
`content` se valida antes de transformarse. No crear un cajón `utils` sin dominio claro.

## Estructura de carpetas

```text
src/
  app/{providers,router,layout,config}/
  domain/{exercise,routine,session,assessment,recommendation,safety,profile,shared}/
  application/{use-cases,ports,services}/
  infrastructure/{persistence,notifications,haptics,media,export-import,platform}/
  features/{onboarding,today,routines,exercises,player,progress,profile}/
  components/{ui,feedback,charts}/
  content/{exercises,routines,assessments,sources}/
  hooks/
  lib/
  styles/
  tests/
```

## Flujo de datos

`UI → caso de uso → puerto → adaptador`. El estado derivado (adherencia, tendencias,
volumen) se calcula, no se persiste, salvo caché invalidada explícitamente. Los
componentes nunca acceden a Capacitor ni al almacenamiento de forma directa.

## Internacionalización (i18n)

- Idiomas: **español (`es`), catalán (`ca`), inglés (`en`)**; fallback `es` (ADR 0008).
- i18next + react-i18next, locales tipados contra `en` (`src/app/i18n/locales/*`).
- El dominio devuelve **claves de mensaje + parámetros**, nunca texto traducido; la
  traducción vive en la UI.
- La elección de idioma se persiste temporalmente en `localStorage` (`lliure.lang`) y
  migrará al `SettingsRepository`.

## Estructura implementada (Fase 1)

```text
src/
  app/
    App.tsx                 composición providers + router
    i18n/                   init de i18next y locales (es/ca/en)
    layout/                 AppShell + BottomNav
    providers/              AppProviders, ThemeProvider (HeroUI useTheme)
    router/                 routes.tsx + router.tsx (React Router v8)
  components/
    feedback/               ErrorBoundary, ErrorState, EmptyState, NotFound, RouteError
    ui/                     icons, ThemeToggle, LanguageSwitcher, PagePlaceholder
  features/                 today, routines, exercises, progress, profile, player, onboarding
  domain/ application/ infrastructure/ content/ hooks/ lib/   (carpetas reservadas)
  styles/globals.css        Tailwind v4 + @heroui/styles
  tests/                    setup + tests
```

## Motor de recomendación

Función **pura** y explicable.

- Entradas: perfil/fecha, `DailyCheckIn`, próxima actividad, carga reciente por
  región/método, tiempo disponible, equipo y restricciones.
- Salida: `Recommendation { status, primary?, alternatives, reasons, excludedMethods, safetyMessage? }`.
- Pasos: (1) banderas rojas → (2) semáforo verde/ámbar/rojo → (3) demanda de la próxima
  actividad → (4) carga reciente por región/método → (5) excluir fatiga contraproducente →
  (6) un objetivo primario y máximo uno secundario → (7) filtrar por tiempo/equipo/
  restricciones → (8) ajustar volumen por dolor/fatiga/DOMS → (9) validar duración →
  (10) explicar selección y exclusiones.
- Los umbrales viven en una **política versionada** centralizada.

Casos de test obligatorios: kickboxing en 2 h + aductor rígido (dinámico, no excéntrico
intenso); overhead + hombro sin dolor (torácica/escápula/rotación/ramp-up); dolor 4
(reducir 30–50 % y rango cómodo); dolor 6 (`stop`); día doble (preparación mínima); noche
libre (estático suave + respiración); DOMS alto de gemelo antes de montaña (excluir
excéntricos).

## Reproductor

Máquina de estados explícita (`PlayerState`) con reducer puro y efectos aislados
(persistencia, háptica, sonido):

```text
idle → preparing → running ⇄ paused → completed | abandoned
```

- Temporizador por timestamps monotónicos.
- Persistir en cambios, pausa y background; restaurar tras cierre.
- Botones grandes, controles de una mano, `aria-live` solo en cambio de ejercicio.
- Confirmar abandono sin bloquear una salida segura.

## Contenido

Pipeline `validate → build`. La validación (`content:validate`) comprueba IDs/slugs,
referencias, dosis, ciclos de progresión, seguridad, evidencia, media y duración. El
contenido inválido rompe el build.
