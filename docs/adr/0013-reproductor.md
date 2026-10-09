# ADR 0013 — Reproductor: máquina de estados y sesión activa restaurable

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

El reproductor debe sobrevivir a pausas, background y reinicio sin corromper la sesión,
con temporizador, lados y sustituciones.

## Decisión

- Máquina **pura** en `src/domain/session/player.ts`: `PlayerState`
  (`running | paused | completed | abandoned | idle`). `buildSteps` parte cada item en
  **un paso por serie y lado** (`left`/`right`); la duración de cada paso es el **tiempo de
  trabajo** prescrito (una serie, sin lados ni descanso), de modo que el contador coincide
  con los segundos que muestra la dosis. Los controles de anterior/siguiente navegan
  **paso a paso** (no saltan de ejercicio entero).
- **Descanso**: el plan lleva `restSeconds` (configurable en el perfil, 5 s por defecto,
  opciones 5/10/15/20) y `buildSteps` inserta un paso de descanso **entre series y entre
  ejercicios** (nunca tras el último), que el reproductor muestra como «Descanso» con un
  botón para saltarlo.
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
