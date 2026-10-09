import type { Reminder, Weekday } from './types'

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

export const REMINDER_BODY_KEY: Record<Reminder['kind'], string> = {
  morning: 'reminders.notification.morning',
  night: 'reminders.notification.night',
  assessment: 'reminders.notification.assessment',
}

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
): ReminderNotificationPlan[] {
  const plans: ReminderNotificationPlan[] = []

  for (const reminder of reminders) {
    if (!reminder.enabled) continue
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

    for (const day of reminder.days) {
      const weekday = ISO_WEEKDAY[day]
      plans.push({
        id: notificationId(reminder.id, weekday),
        titleKey: REMINDER_TITLE_KEY,
        bodyKey: REMINDER_BODY_KEY[reminder.kind],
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
