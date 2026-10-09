# ADR 0013 — Reproductor: máquina de estados y sesión activa restaurable

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El reproductor debe sobrevivir a pausas, background y reinicio sin corromper la sesión,
con temporizador, lados y sustituciones.

## Decisión

- Máquina **pura** en `src/domain/session/player.ts`: `PlayerState`
  (`running | paused | completed | abandoned | idle`). `buildSteps` parte cada item por
  lado (`left`/`right`) y calcula la duración **de un solo lado** (el estimador ya
  multiplica por `perSide`, por lo que no se cuenta dos veces).
- **Tiempo por timestamps**: `running` guarda `stepStartedAtMs` (reloj monotónico); el
  restante se **calcula**, nunca se decrementa. La persistencia guarda `remainingMs` +
  `savedAtMs` (epoch) y al restaurar ajusta por el tiempo transcurrido; si el paso venció
  en background, queda a 0 para que el bucle avance.
- **Sesión activa** persistida en la tabla `activeSessions` (esquema **v2**, migración
  `002_active_session`) tras el puerto `ActiveSessionStore`. Se guarda en cambios, pausa y
  al pasar a background (`visibilitychange`); se limpia al completar o abandonar.
- Al completar se guarda un `SessionLog` y se ofrece un resumen con valoraciones post
  (rigidez, dolor, utilidad). El seguimiento a 24 h queda para la Fase 8.
- Sustitución por "menos intenso": usa la **regresión** del ejercicio actual.
- Háptica/sonido best-effort (`navigator.vibrate` + WebAudio) y configurables por
  `AppSettings`; sustituibles por `@capacitor/haptics` detrás de la misma función.

## Consecuencias

- El paso del tiempo no se corrompe al volver de background o recargar (probado en
  `player-machine.test.ts` y `active-session.test.ts`).
- Añadir un estado al reproductor exige actualizar el tipo `PlayerState` y sus transiciones.
- La sesión activa no se exporta en el backup (es transitoria).
