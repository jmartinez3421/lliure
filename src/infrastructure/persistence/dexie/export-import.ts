import {
  EXPORT_SCHEMA_VERSION,
  type ExportBundle,
  type ExportData,
  type ExportImportService,
  type ImportOptions,
  type ImportResult,
} from '@/application/ports/export-import'
import { normalizeImportBundle } from '@/application/services/export-import'
import type { AppSettings } from '@/domain/profile/types'
import {
  CONTENT_VERSION_KEY,
  type LliureDatabase,
  type StoredSettings,
} from './db'

function toAppSettings(stored: StoredSettings): AppSettings {
  return {
    theme: stored.theme,
    locale: stored.locale,
    haptics: stored.haptics,
    sound: stored.sound,
    voice: stored.voice,
  }
}

export function createExportImportService(
  db: LliureDatabase,
): ExportImportService {
  const collect = async (): Promise<ExportData> => ({
    sessions: await db.sessions.toArray(),
    checkIns: await db.checkIns.toArray(),
    assessments: await db.assessments.toArray(),
    profiles: await db.profiles.toArray(),
    weeklyPlans: await db.weeklyPlans.toArray(),
    customRoutines: await db.customRoutines.toArray(),
    favorites: await db.favorites.toArray(),
    restrictions: await db.restrictions.toArray(),
    settings: (await db.settings.toArray()).map(toAppSettings),
    breathingPresets: await db.breathingPresets.toArray(),
    breathingSessions: await db.breathingSessions.toArray(),
    programEnrollments: await db.programs.toArray(),
  })

  const buildBundle = async (): Promise<ExportBundle> => {
    const contentEntry = await db.meta.get(CONTENT_VERSION_KEY)
    return {
      app: 'lliure',
      schemaVersion: EXPORT_SCHEMA_VERSION,
      contentVersion: contentEntry?.value ?? 'unknown',
      exportedAt: new Date().toISOString(),
      data: await collect(),
    }
  }

  return {
    exportBundle: buildBundle,
    backup: buildBundle,
    importBundle: async (
      bundle: ExportBundle,
      options?: ImportOptions,
    ): Promise<ImportResult> => {
      const normalized = normalizeImportBundle(bundle)
      const backup = options?.createBackup ? await buildBundle() : undefined

      await db.transaction(
        'rw',
        [
          db.sessions,
          db.checkIns,
          db.assessments,
          db.profiles,
          db.weeklyPlans,
          db.customRoutines,
          db.favorites,
          db.restrictions,
          db.settings,
          db.breathingPresets,
          db.breathingSessions,
          db.programs,
        ],
        async () => {
          await Promise.all([
            db.sessions.clear(),
            db.checkIns.clear(),
            db.assessments.clear(),
            db.profiles.clear(),
            db.weeklyPlans.clear(),
            db.customRoutines.clear(),
            db.favorites.clear(),
            db.restrictions.clear(),
            db.settings.clear(),
            db.breathingPresets.clear(),
            db.breathingSessions.clear(),
            db.programs.clear(),
          ])

          await db.sessions.bulkPut(normalized.data.sessions)
          await db.checkIns.bulkPut(normalized.data.checkIns)
          await db.assessments.bulkPut(normalized.data.assessments)
          await db.profiles.bulkPut(normalized.data.profiles)
          await db.weeklyPlans.bulkPut(normalized.data.weeklyPlans)
          await db.customRoutines.bulkPut(normalized.data.customRoutines)
          await db.favorites.bulkPut(normalized.data.favorites)
          await db.restrictions.bulkPut(normalized.data.restrictions)
          await db.breathingPresets.bulkPut(normalized.data.breathingPresets)
          await db.breathingSessions.bulkPut(normalized.data.breathingSessions)
          await db.programs.bulkPut(normalized.data.programEnrollments)
          const storedSettings: StoredSettings[] = normalized.data.settings.map(
            (settings) => ({ id: 'app', ...settings }),
          )
          await db.settings.bulkPut(storedSettings)
        },
      )

      const imported = Object.values(normalized.data).reduce(
        (total, rows) => total + rows.length,
        0,
      )
      return { imported, backup }
    },
  }
}
