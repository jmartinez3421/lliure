import {
  EXPORT_SCHEMA_VERSION,
  type ExportBundle,
  type ExportData,
  type ExportImportService,
  type ImportOptions,
  type ImportResult,
} from '@/application/ports/export-import'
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
      if (bundle.app !== 'lliure') {
        throw new Error('El archivo no es un export de Lliure')
      }
      if (bundle.schemaVersion > EXPORT_SCHEMA_VERSION) {
        throw new Error(
          `schemaVersion ${bundle.schemaVersion} no soportado (máximo ${EXPORT_SCHEMA_VERSION})`,
        )
      }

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
          ])

          await db.sessions.bulkPut(bundle.data.sessions)
          await db.checkIns.bulkPut(bundle.data.checkIns)
          await db.assessments.bulkPut(bundle.data.assessments)
          await db.profiles.bulkPut(bundle.data.profiles)
          await db.weeklyPlans.bulkPut(bundle.data.weeklyPlans)
          await db.customRoutines.bulkPut(bundle.data.customRoutines)
          await db.favorites.bulkPut(bundle.data.favorites)
          await db.restrictions.bulkPut(bundle.data.restrictions)
          const storedSettings: StoredSettings[] = bundle.data.settings.map(
            (settings) => ({ id: 'app', ...settings }),
          )
          await db.settings.bulkPut(storedSettings)
        },
      )

      const imported = Object.values(bundle.data).reduce(
        (total, rows) => total + rows.length,
        0,
      )
      return { imported, backup }
    },
  }
}
