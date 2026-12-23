import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { ca } from '@/app/i18n/locales/ca'
import { en } from '@/app/i18n/locales/en'
import { es } from '@/app/i18n/locales/es'
import { BANNED_PHRASES } from '@/content/validation'
import type { NotificationScheduler } from '@/application/ports/notifications'
import { reconcileReminders } from '@/application/services/reminders'
import {
  buildReminderNotificationPlans,
  isWithinQuietHours,
  notificationId,
  toScheduledNotifications,
  type ScheduledNotification,
} from '@/domain/profile/reminders'
import type { Reminder } from '@/domain/profile/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const reminders: Reminder[] = [
  {
    id: 'r1',
    label: { es: 'morning' },
    time: '07:30',
    days: ['mon', 'wed'],
    enabled: true,
    kind: 'morning',
  },
  {
    id: 'r2',
    label: { es: 'night' },
    time: '22:00',
    days: ['sun'],
    enabled: false,
    kind: 'night',
  },
]

function fakeScheduler(overrides: Partial<NotificationScheduler> = {}): {
  scheduler: NotificationScheduler
  calls: ScheduledNotification[][]
} {
  const calls: ScheduledNotification[][] = []
  const scheduler: NotificationScheduler = {
    isSupported: () => true,
    checkPermission: async () => 'granted',
    requestPermission: async () => 'granted',
    reconcile: async (notifications) => {
      calls.push(notifications)
    },
    ...overrides,
  }
  return { scheduler, calls }
}

describe('reminder planning', () => {
  it('builds one plan per enabled day with stable ids and weekday mapping', () => {
    const plans = buildReminderNotificationPlans(reminders)
    expect(plans).toHaveLength(2)
    expect(plans.map((plan) => plan.weekday)).toEqual([1, 3])
    expect(plans[0]?.id).toBe(notificationId('r1', 1))
    expect(plans[0]?.hour).toBe(7)
    expect(plans[0]?.minute).toBe(30)
  })

  it('skips reminders with an invalid time', () => {
    const invalid: Reminder[] = [{ ...reminders[0]!, time: 'nope' }]
    expect(buildReminderNotificationPlans(invalid)).toHaveLength(0)
  })

  it('translates plans into scheduled notifications', () => {
    const plans = buildReminderNotificationPlans(reminders)
    const scheduled = toScheduledNotifications(plans, (key) => `t:${key}`)
    expect(scheduled[0]?.title).toBe('t:reminders.notification.title')
    expect(scheduled[0]?.body).toMatch(/^t:reminders\.notification\.morning-/)
  })

  it('no repite la misma frase dos días seguidos', () => {
    const daily = buildReminderNotificationPlans([
      {
        ...reminders[0]!,
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      },
    ])
    const bodies = daily.map((plan) => plan.bodyKey)
    bodies.forEach((body, index) => {
      expect(body).not.toBe(bodies[(index + 1) % bodies.length])
    })
  })

  it('Floki avisa en los tres idiomas, sin promesas ni culpa', () => {
    const kinds = ['morning', 'night', 'assessment'] as const
    const keys = kinds.flatMap((kind) =>
      buildReminderNotificationPlans([
        {
          ...reminders[0]!,
          kind,
          days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
        },
      ]).map((plan) => plan.bodyKey.split('.').at(-1)!),
    )
    const guilt =
      /fallad|abandon|decepcion|perder[aá]s|fallat|decebut|failed|disappoint|you will lose/i
    for (const locale of [es, ca, en]) {
      const texts: Record<string, string> = locale.reminders.notification
      expect(texts.title).toBe('Floki')
      for (const key of keys) {
        const text = texts[key]
        expect(text, key).toBeTruthy()
        expect(text!.length).toBeLessThanOrEqual(90)
        expect(text).not.toMatch(guilt)
        for (const phrase of BANNED_PHRASES) {
          expect(text!.toLowerCase()).not.toContain(phrase)
        }
      }
    }
  })

  it('detects quiet hours, including windows across midnight', () => {
    expect(isWithinQuietHours(23, 0, { start: 22, end: 7 })).toBe(true)
    expect(isWithinQuietHours(6, 30, { start: 22, end: 7 })).toBe(true)
    expect(isWithinQuietHours(12, 0, { start: 22, end: 7 })).toBe(false)
    expect(isWithinQuietHours(9, 0, { start: 8, end: 17 })).toBe(true)
    expect(isWithinQuietHours(20, 0, { start: 8, end: 17 })).toBe(false)
  })

  it('skips reminders within quiet hours', () => {
    const enabled: Reminder[] = [
      {
        ...reminders[0]!,
        id: 'm',
        time: '07:30',
        days: ['mon'],
        enabled: true,
      },
      {
        ...reminders[1]!,
        id: 'n',
        time: '22:00',
        days: ['mon'],
        enabled: true,
      },
    ]
    const plans = buildReminderNotificationPlans(enabled, {
      quietHours: { start: 22, end: 7 },
    })
    expect(plans).toHaveLength(1)
    expect(plans[0]?.hour).toBe(7)
  })

  it('skips disabled categories', () => {
    const plans = buildReminderNotificationPlans(reminders, {
      disabledKinds: ['morning'],
    })
    expect(plans).toHaveLength(0)
  })
})

describe('reconcileReminders', () => {
  it('schedules notifications when permission is granted', async () => {
    const { scheduler, calls } = fakeScheduler()
    const notifications = toScheduledNotifications(
      buildReminderNotificationPlans(reminders),
      (key) => key,
    )
    const result = await reconcileReminders(scheduler, notifications)
    expect(result.permission).toBe('granted')
    expect(result.scheduled).toBe(2)
    expect(calls[0]).toEqual(notifications)
  })

  it('clears notifications when permission is denied', async () => {
    const { scheduler, calls } = fakeScheduler({
      checkPermission: async () => 'denied',
    })
    const result = await reconcileReminders(scheduler, [])
    expect(result.permission).toBe('denied')
    expect(result.scheduled).toBe(0)
    expect(calls[0]).toEqual([])
  })

  it('does nothing when the platform is unsupported', async () => {
    const { scheduler, calls } = fakeScheduler({ isSupported: () => false })
    const result = await reconcileReminders(scheduler, [])
    expect(result.permission).toBe('denied')
    expect(calls).toHaveLength(0)
  })
})

describe('reminder persistence', () => {
  const databases: LliureDatabase[] = []

  afterEach(async () => {
    await Promise.all(databases.splice(0).map((db) => db.delete()))
  })

  it('saves, lists and removes reminders', async () => {
    const db = new LliureDatabase(
      `lliure-reminders-${Math.random().toString(36).slice(2)}`,
    )
    databases.push(db)
    const repositories = createRepositories(db)

    await repositories.reminders.save(reminders[0]!)
    expect(await repositories.reminders.list()).toHaveLength(1)
    await repositories.reminders.remove('r1')
    expect(await repositories.reminders.list()).toHaveLength(0)
  })
})
