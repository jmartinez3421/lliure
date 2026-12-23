import type { AppSettings } from '@/domain/profile/types'
import type { StoredSettings } from './db'

/** Ajustes sin el `id` interno. Único mapeo: lo usan el repositorio y el export. */
export function toAppSettings(stored: StoredSettings): AppSettings {
  return {
    theme: stored.theme,
    locale: stored.locale,
    haptics: stored.haptics,
    sound: stored.sound,
    voice: stored.voice,
    analyticsConsent: stored.analyticsConsent ?? false,
    weeklyGoal: stored.weeklyGoal,
    quietHours: stored.quietHours,
    disabledReminderKinds: stored.disabledReminderKinds,
    reducedMotion: stored.reducedMotion ?? false,
  }
}
