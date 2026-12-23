import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import type {
  ExportBundle,
  ExportData,
} from '@/application/ports/export-import'
import {
  normalizeImportBundle,
  validateImportBundle,
} from '@/application/services/export-import'
import { buildCustomExercise } from '@/domain/exercise/custom'
import type { SessionLog } from '@/domain/session/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const base = {
  app: 'lliure' as const,
  schemaVersion: 1,
  contentVersion: '1.0.0',
  exportedAt: '2026-01-01T00:00:00.000Z',
}

function emptyData(): ExportData {
  return {
    sessions: [],
    checkIns: [],
    assessments: [],
    profiles: [],
    weeklyPlans: [],
    customRoutines: [],
    customExercises: [],
    favorites: [],
    restrictions: [],
    settings: [],
    breathingPresets: [],
    breathingSessions: [],
    programEnrollments: [],
    reminders: [],
    gamification: [],
    wellnessLogs: [],
  }
}

const session: SessionLog = {
  id: 's1',
  startedAt: '2026-01-01T00:00:00.000Z',
  plannedItems: [],
  completedItems: [],
}

describe('normalizeImportBundle', () => {
  it('fills missing data arrays from an older export', () => {
    const bundle = {
      ...base,
      data: { sessions: [session] },
    } as unknown as ExportBundle
    const normalized = normalizeImportBundle(bundle)
    expect(normalized.data.sessions).toHaveLength(1)
    expect(normalized.data.assessments).toEqual([])
    expect(normalized.data.settings).toEqual([])
    expect(normalized.data.customExercises).toEqual([])
  })

  it('rejects a future schema version', () => {
    expect(() =>
      normalizeImportBundle({
        ...base,
        schemaVersion: 999,
        data: emptyData(),
      }),
    ).toThrow()
  })

  it('rejects a file that is not a Lliure export', () => {
    expect(() =>
      normalizeImportBundle({
        ...base,
        app: 'other' as 'lliure',
        data: emptyData(),
      }),
    ).toThrow()
  })

  it('validates a bundle without throwing', () => {
    expect(validateImportBundle(null)).toContain('import.error.notObject')
    expect(validateImportBundle({ app: 'other' })).toContain(
      'import.error.notLliure',
    )
    expect(
      validateImportBundle({ app: 'lliure', schemaVersion: 999 }),
    ).toContain('import.error.version')
    expect(validateImportBundle({ app: 'lliure', schemaVersion: 1 })).toEqual(
      [],
    )
  })
})

describe('import migration', () => {
  const databases: LliureDatabase[] = []

  afterEach(async () => {
    await Promise.all(databases.splice(0).map((db) => db.delete()))
  })

  it('imports an older bundle with partial data and keeps a backup', async () => {
    const db = new LliureDatabase(
      `lliure-import-${Math.random().toString(36).slice(2)}`,
    )
    databases.push(db)
    const repositories = createRepositories(db)

    const result = await repositories.exportImport.importBundle(
      { ...base, data: { sessions: [session] } } as unknown as ExportBundle,
      { createBackup: true },
    )

    expect(result.imported).toBe(1)
    expect(result.backup).toBeDefined()
    expect(await repositories.sessions.list()).toHaveLength(1)
  })

  it('does not modify the database when the file is corrupt', async () => {
    const db = new LliureDatabase(
      `lliure-import-${Math.random().toString(36).slice(2)}`,
    )
    databases.push(db)
    const repositories = createRepositories(db)
    await repositories.sessions.save(session)

    await expect(
      repositories.exportImport.importBundle({
        app: 'other',
      } as unknown as ExportBundle),
    ).rejects.toThrow()
    expect(await repositories.sessions.list()).toHaveLength(1)
  })

  it('exports and re-imports custom exercises', async () => {
    const db = new LliureDatabase(
      `lliure-import-${Math.random().toString(36).slice(2)}`,
    )
    databases.push(db)
    const repositories = createRepositories(db)
    const custom = buildCustomExercise(
      {
        name: { es: 'Ejercicio propio' },
        summary: { es: 'Resumen' },
        instructions: { es: ['Paso'] },
        cues: { es: [] },
        commonMistakes: { es: [] },
        stopSignals: { es: ['Detente si duele.'] },
        regions: ['knee'],
        methods: ['static'],
        equipment: ['none'],
        goals: [],
        defaultPrescription: {
          mode: 'duration',
          sets: 2,
          value: 30,
          unit: 'seconds',
          perSide: false,
          restSeconds: 15,
        },
        unilateral: false,
      },
      {
        id: 'custom-1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    )

    await repositories.exercises.saveCustom(custom)
    const bundle = await repositories.exportImport.exportBundle()
    expect(bundle.data.customExercises).toHaveLength(1)

    await repositories.exercises.deleteCustom(custom.id)
    await repositories.exportImport.importBundle(bundle)
    expect(await repositories.exercises.listCustom()).toHaveLength(1)
  })

  it('merging twice does not duplicate entities', async () => {
    const db = new LliureDatabase(
      `lliure-import-${Math.random().toString(36).slice(2)}`,
    )
    databases.push(db)
    const repositories = createRepositories(db)
    await repositories.sessions.save(session)
    const bundle = await repositories.exportImport.exportBundle()

    await repositories.exportImport.importBundle(bundle, { mode: 'merge' })
    await repositories.exportImport.importBundle(bundle, { mode: 'merge' })
    expect(await repositories.sessions.list()).toHaveLength(1)
  })
})
