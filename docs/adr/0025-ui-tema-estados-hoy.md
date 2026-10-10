# ADR 0025 — Tema claro/oscuro/sistema, estados defensivos y claridad de Hoy

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El modelo ya prometía `AppTheme = 'dark' | 'light' | 'system'` (`AppSettings.theme`),
pero solo existían tokens oscuros y **ningún control** en la UI: `useAppTheme` no tenía
consumidores. Además, varias pantallas devolvían `null` mientras cargaban (experiencia en
blanco) y la tarjeta de recomendación mostraba la lista completa de items sin contexto ni
acción secundaria clara.

## Decisión

1. **Tema funcional.** Se añaden los tokens del tema **claro** en
   `src/styles/lliure-theme.css` (`:root.light` / `:root[data-theme='light']`) con el mismo
   vocabulario semántico. `ThemeProvider` sincroniza con `AppSettings.theme` y HeroUI aplica
   la clase/`data-theme` al documento; el control vive en Ajustes (Perfil).
2. **Contraste medido.** `src/tests/theme-contrast.test.ts` calcula el ratio WCAG 2.1 y exige
   **AA (≥4,5)** en texto y acentos para ambos temas, de forma determinista y sin navegador.
3. **Estados defensivos.** Nuevo `Skeleton`/`PageSkeleton`
   (`src/components/ui/Skeleton.tsx`) con `role="status"` + `aria-busy`. Las pantallas clave
   (Hoy, Progreso, Perfil, Detalle/Constructor de rutina) muestran esqueleto en lugar de
   `null`.
4. **Hoy más claro.** La recomendación es una tarjeta compacta con objetivo, duración, nº de
   ejercicios, **«Adaptado por»** (contexto: próxima actividad, minutos, fatiga, dolor),
   **2–3 motivos** visibles, **previsualización de 3–5 ejercicios** con propósito, **una sola
   acción primaria** (Iniciar) y secundarias (¿por qué?, otras opciones, ajustar). Las
   alternativas se revelan bajo demanda.
5. **Player.** Indicador de **serie** además del de lado; controles grandes ya existentes. El
   modo silencioso se cubre con los ajustes de sonido/vibración (feedback nunca imprescindible).
6. **Biblioteca.** Los filtros avanzados (capacidad, acción, fase, impacto) se agrupan tras
   **«Más filtros»** con contador; los filtros principales (región, deporte, método, equipo)
   quedan visibles.

## Consecuencias

- Los modos dark/light/system funcionan y su contraste es verificable por test.
- No hay pantallas en blanco durante la carga.
- Hoy comunica «qué hacer ahora» con una sola acción primaria y contexto explícito.
- **Diferido (mismo bloque de Fase 3, requiere prototipo y test de usabilidad):** reducción de
  6 a 5 pestañas (Plan / Explorar / Más), calendario semanal editable, vistas de biblioteca por
  objetivo y mapa corporal ilustrado. No se cambia la navegación por criterio estético sin
  pruebas.
