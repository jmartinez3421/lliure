import {
  EXPORT_SCHEMA_VERSION,
  type ExportBundle,
  type ExportData,
  type ExportImportService,
  type ImportOptions,
  type ImportResult,
} from '@/application/ports/export-import'
import {
  normalizeImportBundle,
  validateImportBundle,
} from '@/application/services/export-import'
import {
  CONTENT_VERSION_KEY,
  type LliureDatabase,
  type StoredSettings,
} from './db'
import { toAppSettings } from './settings-mapper'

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
    customExercises: await db.customExercises.toArray(),
    favorites: await db.favorites.toArray(),
    restrictions: await db.restrictions.toArray(),
    settings: (await db.settings.toArray()).map(toAppSettings),
    breathingPresets: await db.breathingPresets.toArray(),
    breathingSessions: await db.breathingSessions.toArray(),
    programEnrollments: await db.programs.toArray(),
    reminders: await db.reminders.toArray(),
    gamification: await db.gamificationState.toArray(),
    wellnessLogs: await db.wellnessLogs.toArray(),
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

  const clearAll = async (): Promise<void> => {
    await db.transaction(
      'rw',
      [
        db.sessions,
        db.checkIns,
        db.assessments,
        db.profiles,
        db.weeklyPlans,
        db.customRoutines,
        db.customExercises,
        db.favorites,
        db.restrictions,
        db.settings,
        db.breathingPresets,
        db.breathingSessions,
        db.programs,
        db.reminders,
        db.gamificationState,
        db.wellnessLogs,
        db.activeSessions,
        db.activeBreathing,
        db.activeWellness,
      ],
      async () => {
        await Promise.all([
          db.sessions.clear(),
          db.checkIns.clear(),
          db.assessments.clear(),
          db.profiles.clear(),
          db.weeklyPlans.clear(),
          db.customRoutines.clear(),
          db.customExercises.clear(),
          db.favorites.clear(),
          db.restrictions.clear(),
          db.settings.clear(),
          db.breathingPresets.clear(),
          db.breathingSessions.clear(),
          db.programs.clear(),
          db.reminders.clear(),
          db.gamificationState.clear(),
          db.wellnessLogs.clear(),
          db.activeSessions.clear(),
          db.activeBreathing.clear(),
          db.activeWellness.clear(),
        ])
      },
    )
  }

  return {
    exportBundle: buildBundle,
    backup: buildBundle,
    clearAll,
    importBundle: async (
      bundle: ExportBundle,
      options?: ImportOptions,
    ): Promise<ImportResult> => {
      // Validar ANTES de tocar la base: un archivo corrupto no la modifica.
      const errors = validateImportBundle(bundle)
      if (errors.length > 0) {
        throw new Error(`Import inválido: ${errors.join(', ')}`)
      }
      const normalized = normalizeImportBundle(bundle)
      const mode = options?.mode ?? 'replace'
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
          db.customExercises,
          db.favorites,
          db.restrictions,
          db.settings,
          db.breathingPresets,
          db.breathingSessions,
          db.programs,
          db.reminders,
          db.gamificationState,
          db.wellnessLogs,
        ],
        async () => {
          // `merge` no borra: `bulkPut` es idempotente por id (importar dos
          // veces no duplica entidades). `replace` sustituye todo.
          if (mode === 'replace') {
            await Promise.all([
              db.sessions.clear(),
              db.checkIns.clear(),
              db.assessments.clear(),
              db.profiles.clear(),
              db.weeklyPlans.clear(),
              db.customRoutines.clear(),
              db.customExercises.clear(),
              db.favorites.clear(),
              db.restrictions.clear(),
              db.settings.clear(),
              db.breathingPresets.clear(),
              db.breathingSessions.clear(),
              db.programs.clear(),
              db.reminders.clear(),
              db.gamificationState.clear(),
              db.wellnessLogs.clear(),
            ])
          }

          await db.sessions.bulkPut(normalized.data.sessions)
          await db.checkIns.bulkPut(normalized.data.checkIns)
          await db.assessments.bulkPut(normalized.data.assessments)
          await db.profiles.bulkPut(normalized.data.profiles)
          await db.weeklyPlans.bulkPut(normalized.data.weeklyPlans)
          await db.customRoutines.bulkPut(normalized.data.customRoutines)
          await db.customExercises.bulkPut(normalized.data.customExercises)
          await db.favorites.bulkPut(normalized.data.favorites)
          await db.restrictions.bulkPut(normalized.data.restrictions)
          await db.breathingPresets.bulkPut(normalized.data.breathingPresets)
          await db.breathingSessions.bulkPut(normalized.data.breathingSessions)
          await db.programs.bulkPut(normalized.data.programEnrollments)
          await db.reminders.bulkPut(normalized.data.reminders)
          await db.gamificationState.bulkPut(normalized.data.gamification)
          await db.wellnessLogs.bulkPut(normalized.data.wellnessLogs)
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
