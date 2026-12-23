# ADR 0031 — Respiración integrada

- **Estado:** sustituido por ADR 0045
- **Fecha:** 2026-10-10

## Contexto

La respiración no **restauraba la sesión activa** tras background/cierre (a diferencia del
reproductor principal), no avisaba de mareo y la animación no era opcional.

## Decisión

1. **Sesión restaurable**: `PersistedBreathing` + puerto `ActiveBreathingStore` + tabla
   `activeBreathing` (esquema Dexie **v10**, migración `010_active_breathing`).
   `useBreathingPlayer` persiste en cada cambio y en `visibilitychange`, **restaura** al
   montar (si no hay plan en el estado de ruta) y **limpia** al completar/abandonar. La
   función `restore` del player se generalizó a un snapshot **estructural** (sirve para
   `PersistedPlayer` y `PersistedBreathing`).
2. **Aviso de parada** visible durante la sesión (mareo, molestia o falta de aire).
3. **Animación opcional**: botón para ocultar el orbe. El orbe ya respeta
   `prefers-reduced-motion` y **no es necesario** para seguir la respiración (fase +
   temporizador + guía sonora/háptica por fase).
4. La respiración **no importa `content`** y **no hace claims terapéuticos** (copy prudente).

## Consecuencias

- La respiración sobrevive a background/cierre y se registra correctamente.
- Se puede seguir **sin mirar la pantalla** (sonido/háptica por fase) y **sin animación**.
- **Pendiente:** propósitos explícitos por preset, recordatorios propios de respiración,
  export/import desde la UI y evaluación de ritmos personalizados (sin asumir 5–6 rpm).
