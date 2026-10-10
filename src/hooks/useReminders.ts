import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  reconcileReminders,
  requestReminderPermission,
} from '@/application/services/reminders'
import type { NotificationPermission } from '@/application/ports/notifications'
import {
  buildReminderNotificationPlans,
  toScheduledNotifications,
  type ReminderSettings,
} from '@/domain/profile/reminders'
import type { Reminder } from '@/domain/profile/types'
import { createNotificationScheduler } from '@/infrastructure/notifications'

export function useReminders() {
  const repositories = useRepositoriesOrNull()
  const { t } = useTranslation()
  const scheduler = useMemo(() => createNotificationScheduler(), [])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [permission, setPermission] = useState<NotificationPermission>('prompt')
  const [loaded, setLoaded] = useState(repositories === undefined)
  const settingsRef = useRef<ReminderSettings>({})

  useEffect(() => {
    if (!repositories) return
    void repositories.settings
      .get()
      .then((settings) => {
        settingsRef.current = {
          quietHours: settings?.quietHours,
          disabledKinds: settings?.disabledReminderKinds,
        }
      })
      .catch(() => undefined)
  }, [repositories])

  const apply = useCallback(
    async (list: Reminder[]) => {
      const notifications = toScheduledNotifications(
        buildReminderNotificationPlans(list, settingsRef.current),
        (key) => t(key),
      )
      const result = await reconcileReminders(scheduler, notifications)
      setPermission(result.permission)
    },
    [scheduler, t],
  )

  useEffect(() => {
    if (!repositories) return
    repositories.reminders
      .list()
      .then((list) => {
        setReminders(list)
        setLoaded(true)
        void apply(list)
      })
      .catch(() => setLoaded(true))
  }, [repositories, apply])

  const save = useCallback(
    async (reminder: Reminder) => {
      if (!repositories) return
      await repositories.reminders.save(reminder).catch(() => undefined)
      const next = reminders.some((item) => item.id === reminder.id)
        ? reminders.map((item) => (item.id === reminder.id ? reminder : item))
        : [...reminders, reminder]
      setReminders(next)
      void apply(next)
    },
    [repositories, reminders, apply],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!repositories) return
      await repositories.reminders.remove(id).catch(() => undefined)
      const next = reminders.filter((item) => item.id !== id)
      setReminders(next)
      void apply(next)
    },
    [repositories, reminders, apply],
  )

  const enable = useCallback(async () => {
    const result = await requestReminderPermission(scheduler)
    setPermission(result)
    await apply(reminders)
  }, [scheduler, reminders, apply])

  return {
    reminders,
    permission,
    loaded,
    supported: scheduler.isSupported(),
    save,
    remove,
    enable,
  }
}
