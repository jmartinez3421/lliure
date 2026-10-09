import type { ScheduledNotification } from '@/domain/profile/reminders'

export type NotificationPermission = 'granted' | 'denied' | 'prompt'

export interface NotificationScheduler {
  /** ¿La plataforma soporta notificaciones locales programadas? */
  isSupported(): boolean
  checkPermission(): Promise<NotificationPermission>
  requestPermission(): Promise<NotificationPermission>
  /** Cancela las programadas y programa exactamente las indicadas. */
  reconcile(notifications: ScheduledNotification[]): Promise<void>
}
