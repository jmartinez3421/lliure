import { Capacitor } from '@capacitor/core'
import { LocalNotifications, Weekday } from '@capacitor/local-notifications'
import type {
  NotificationPermission,
  NotificationScheduler,
} from '@/application/ports/notifications'
import type { ScheduledNotification } from '@/domain/profile/reminders'

function toPermission(state: string): NotificationPermission {
  if (state === 'granted') return 'granted'
  if (state === 'denied') return 'denied'
  return 'prompt'
}

/**
 * Capacitor numera la semana domingo = 1 … sábado = 7; internamente usamos ISO
 * (lunes = 1). Conversión: lunes 1 → 2 … domingo 7 → 1.
 */
function toCapacitorWeekday(isoWeekday: number): Weekday {
  return ((isoWeekday % 7) + 1) as Weekday
}

/**
 * Adaptador de notificaciones locales. Solo actúa en nativo; en web es un
 * no-op seguro (web no puede programar notificaciones sin servidor).
 */
export function createNotificationScheduler(): NotificationScheduler {
  const native = Capacitor.isNativePlatform()

  return {
    isSupported: () => native,

    checkPermission: async () => {
      if (!native) return 'denied'
      const status = await LocalNotifications.checkPermissions()
      return toPermission(status.display)
    },

    requestPermission: async () => {
      if (!native) return 'denied'
      const status = await LocalNotifications.requestPermissions()
      return toPermission(status.display)
    },

    reconcile: async (notifications: ScheduledNotification[]) => {
      if (!native) return
      const pending = await LocalNotifications.getPending()
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((item) => ({ id: item.id })),
        })
      }
      if (notifications.length === 0) return
      await LocalNotifications.schedule({
        notifications: notifications.map((item) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          schedule: {
            on: {
              weekday: toCapacitorWeekday(item.weekday),
              hour: item.hour,
              minute: item.minute,
            },
            repeats: true,
            allowWhileIdle: true,
          },
        })),
      })
    },
  }
}
