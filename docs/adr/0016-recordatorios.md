# ADR 0016 — Recordatorios locales

- Estado: aceptada
- Fecha: 2026-10-09

## Contexto

Se necesitan recordatorios locales (mañana, noche, evaluación) sin servidor, pidiendo
permiso en Android (13+) solo cuando el usuario los activa, y sin romper si lo rechaza.

## Decisión

- Puerto `NotificationScheduler` (`src/application/ports/notifications.ts`) y adaptador
  `@capacitor/local-notifications` en `src/infrastructure/notifications`. En web es un
  **no-op seguro** (`isSupported() === false`); no se programan notificaciones sin servidor.
- **Planificación pura** en `src/domain/profile/reminders.ts`: un plan por día habilitado,
  ids numéricos estables (`notificationId`), mapeo a `Weekday` de Capacitor
  (Sunday = 1) y descarte de tiempos inválidos o recordatorios deshabilitados.
- La traducción de título/cuerpo ocurre en el hook que llama (`toScheduledNotifications`
  recibe un `translate`): ni el dominio ni la infraestructura contienen texto traducido.
- `reconcileReminders` (`src/application/services/reminders.ts`): si no hay permiso,
  **cancela** lo programado y no agenda; si lo hay, reemplaza la lista completa. **Nunca
  lanza** (aceptar o rechazar no rompe).
- El permiso se pide **solo al activar** (`requestPermission`), nunca al arrancar. El
  plugin aporta `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM` y `RECEIVE_BOOT_COMPLETED`
  por manifest merger.
- Los recordatorios se guardan en la tabla `reminders` (esquema **v3**, migración
  `003_reminders`) tras `ReminderRepository`.
- Perfil: ajustes de háptica/sonido/voz y gestor de recordatorios (tipo, hora, días,
  activo) en hora local.

## Consecuencias

- Rechazar el permiso deja la app coherente: no se agenda nada y se limpia lo pendiente.
- «Pendientes coherentes»: cada reconciliación cancela todo y reprograma la lista vigente.
- En web no hay notificaciones programadas (limitación documentada); Android es el destino.
