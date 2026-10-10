# ADR 0030 — Adherencia, hábitos y recordatorios

- **Estado:** aceptado
- **Fecha:** 2026-10-10

## Contexto

Faltaba un **objetivo semanal flexible**, la constancia podía medirse de forma punitiva y
los recordatorios no respetaban **franjas de silencio** ni categorías desactivables.

## Decisión

1. **Objetivo semanal flexible**: `AppSettings.weeklyGoal` (`{ kind: 'sessions' | 'minutes',
   target }`) + migración Dexie **v9** (`009_weekly_goal`) que rellena un default si falta.
   Control en Ajustes.
2. **Dominio puro** (`src/domain/profile/goals.ts`): `weeklyGoalProgress`, `activityStreak`
   (constancia **compasiva**: no se resetea a 0 si la semana actual está vacía),
   `weeklySummary` (resumen con **una** acción concreta) y `suggestDurationAdjustment`
   (acortar la sesión si se salta mucho; reversible y explicado).
3. **Recordatorios**: `ReminderSettings` (franja de silencio + categorías desactivadas)
   aplicado en `buildReminderNotificationPlans`; `isWithinQuietHours` soporta ventanas que
   cruzan medianoche. El permiso se pide **solo al activar** y `reconcileReminders` **nunca
   lanza**.
4. **UI**: tarjeta de objetivo/constancia/acción en Progreso; controles de objetivo y
   silencio en Ajustes. Copy **neutral**, sin culpa ni urgencia falsa.

## Consecuencias

- El usuario puede mantener un objetivo **sin rachas punitivas**.
- Cada recordatorio es explicable y desactivable (por categoría o franja).
- **Pendiente:** snooze/«hoy no» con acciones de notificación, intenciones de implementación
  explícitas («al levantarme», «después de entrenar»), planes «mínimo viable» (3/5/8/10 min)
  y no notificar tras cumplir el objetivo.
