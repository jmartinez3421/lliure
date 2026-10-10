# ADR 0034 — Accesibilidad, rendimiento y robustez

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

El bundle único superaba los **500 kB** (aviso de Vite) y no había una preferencia de
**movimiento reducido** persistida. Faltaba verificar el **rendimiento** con historiales
largos y la **robustez** de la restauración.

## Decisión

1. **Code-splitting por ruta**: cada pantalla se carga con `React.lazy` + `Suspense`
   (`PageSkeleton` como fallback). El bundle inicial baja de **~573 kB a ~388 kB**
   (gzip ~142 kB → **~98 kB**) y **desaparece el aviso** de chunk > 500 kB.
2. **Movimiento reducido persistido** (`AppSettings.reducedMotion`, migración Dexie **v12**):
   `MotionShell` aplica `reducedMotion="always"` a Framer Motion (además de
   `prefers-reduced-motion`). Toggle en Ajustes.
3. **Robustez verificada**: test de IndexedDB con **1.500 sesiones** (guardado + agregación) y
   de restauración; la sesión activa ya sobrevive a cierre/background (snapshot por
   timestamps, ADR 0013/0031).
4. **Fallback de carga accesible** (`PageSkeleton` con `role="status"`) como fallback de
   Suspense: ninguna pantalla queda en blanco.

## Consecuencias

- Bundle inicial por debajo del umbral; cada pantalla en su chunk.
- Movimiento reducido respetado por defecto (`user`) y forzable por el usuario.
- Historiales largos verificados sin degradación en la agregación.
- **No verificable en este entorno (pendiente en dispositivo/CI):** auditoría **axe en
  navegador real**, **TalkBack** en Android, **LCP/INP** y presupuestos de rendimiento
  bloqueantes en CI, y pruebas en **API Android mínima y reciente**. Se documentan como
  pendientes de ejecución manual/CI.
