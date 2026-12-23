import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import type { AppSettings } from '@/domain/profile/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

it('devuelve todos los ajustes guardados', async () => {
  const db = new LliureDatabase(
    `lliure-settings-${Math.random().toString(36).slice(2)}`,
  )
  const settings: Required<AppSettings> = {
    theme: 'light',
    locale: 'ca',
    haptics: false,
    sound: false,
    voice: true,
    analyticsConsent: true,
    weeklyGoal: { kind: 'minutes', target: 45 },
    quietHours: { start: 21, end: 8 },
    disabledReminderKinds: [],
    reducedMotion: true,
  }
  const repositories = createRepositories(db)
  await repositories.settings.save(settings)
  expect(await repositories.settings.get()).toEqual(settings)
  await db.delete()
})
