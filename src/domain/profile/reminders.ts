import type { QuietHours, Reminder, Weekday } from './types'

/** Ajustes que afectan a la programación de recordatorios. */
export type ReminderSettings = {
  quietHours?: QuietHours
  disabledKinds?: Reminder['kind'][]
}

/**
 * ¿La hora cae en la franja de silencio? Soporta ventanas que cruzan
 * medianoche (p. ej. 22 → 7).
 */
export function isWithinQuietHours(
  hour: number,
  minute: number,
  quiet?: QuietHours,
): boolean {
  if (!quiet) return false
  const value = hour * 60 + minute
  const start = quiet.start * 60
  const end = quiet.end * 60
  if (start === end) return false
  if (start < end) return value >= start && value < end
  return value >= start || value < end
}

export const REMINDER_TITLE_KEY = 'reminders.notification.title'

/** Numeración ISO usada por la app: lunes = 1 … domingo = 7. */
export const ISO_WEEKDAY: Record<Weekday, number> = {
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
  sun: 7,
}

/** Tres frases por tipo. */
const REMINDER_BODY_KEYS: Record<
  Reminder['kind'],
  readonly [string, string, string]
> = {
  morning: [
    'reminders.notification.morning-1',
    'reminders.notification.morning-2',
    'reminders.notification.morning-3',
  ],
  night: [
    'reminders.notification.night-1',
    'reminders.notification.night-2',
    'reminders.notification.night-3',
  ],
  assessment: [
    'reminders.notification.assessment-1',
    'reminders.notification.assessment-2',
    'reminders.notification.assessment-3',
  ],
}

/** Frase de cada día, de lunes a domingo: nunca la misma dos días seguidos. */
const BODY_BY_WEEKDAY = [0, 1, 2, 0, 1, 2, 1] as const

export type ReminderNotificationPlan = {
  id: number
  titleKey: string
  bodyKey: string
  weekday: number
  hour: number
  minute: number
}

export type ScheduledNotification = {
  id: number
  title: string
  body: string
  /** Día ISO: lunes = 1 … domingo = 7. */
  weekday: number
  hour: number
  minute: number
}

/** Id numérico estable (32-bit) a partir del recordatorio y el día (ISO). */
export function notificationId(reminderId: string, weekday: number): number {
  const key = `${reminderId}:${weekday}`
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0
  }
  return Math.abs(hash) % 2_147_483_647
}

export function buildReminderNotificationPlans(
  reminders: Reminder[],
  settings: ReminderSettings = {},
): ReminderNotificationPlan[] {
  const plans: ReminderNotificationPlan[] = []

  for (const reminder of reminders) {
    if (!reminder.enabled) continue
    if (settings.disabledKinds?.includes(reminder.kind)) continue
    const [hourPart, minutePart] = reminder.time.split(':')
    const hour = Number(hourPart)
    const minute = Number(minutePart)
    if (
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      continue
    }
    // Respetar la franja de silencio.
    if (isWithinQuietHours(hour, minute, settings.quietHours)) continue

    for (const day of reminder.days) {
      const weekday = ISO_WEEKDAY[day]
      plans.push({
        id: notificationId(reminder.id, weekday),
        titleKey: REMINDER_TITLE_KEY,
        bodyKey:
          REMINDER_BODY_KEYS[reminder.kind][BODY_BY_WEEKDAY[weekday - 1]!]!,
        weekday,
        hour,
        minute,
      })
    }
  }

  return plans
}

export function toScheduledNotifications(
  plans: ReminderNotificationPlan[],
  translate: (key: string) => string,
): ScheduledNotification[] {
  return plans.map((plan) => ({
    id: plan.id,
    title: translate(plan.titleKey),
    body: translate(plan.bodyKey),
    weekday: plan.weekday,
    hour: plan.hour,
    minute: plan.minute,
  }))
}
