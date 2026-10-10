import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import type {
  ExportBundle,
  ExportData,
} from '@/application/ports/export-import'
import { normalizeImportBundle } from '@/application/services/export-import'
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
    favorites: [],
    restrictions: [],
    settings: [],
    breathingPresets: [],
    breathingSessions: [],
    programEnrollments: [],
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
})
