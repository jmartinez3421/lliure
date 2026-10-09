import type {
  NotificationPermission,
  NotificationScheduler,
} from '@/application/ports/notifications'
import type { ScheduledNotification } from '@/domain/profile/reminders'

export type ReconcileResult = {
  scheduled: number
  permission: NotificationPermission
}

/**
 * Deja las notificaciones programadas coherentes con la lista dada: si no hay
 * permiso, cancela todo; si lo hay, reemplaza la lista. Nunca lanza.
 */
export async function reconcileReminders(
  scheduler: NotificationScheduler,
  notifications: ScheduledNotification[],
): Promise<ReconcileResult> {
  try {
    if (!scheduler.isSupported()) {
      return { scheduled: 0, permission: 'denied' }
    }
    const permission = await scheduler.checkPermission()
    if (permission !== 'granted') {
      await scheduler.reconcile([])
      return { scheduled: 0, permission }
    }
    await scheduler.reconcile(notifications)
    return { scheduled: notifications.length, permission }
  } catch {
    return { scheduled: 0, permission: 'denied' }
  }
}

export async function requestReminderPermission(
  scheduler: NotificationScheduler,
): Promise<NotificationPermission> {
  try {
    if (!scheduler.isSupported()) return 'denied'
    return await scheduler.requestPermission()
  } catch {
    return 'denied'
  }
}
