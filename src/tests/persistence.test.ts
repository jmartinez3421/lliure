import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import type { AssessmentResult } from '@/domain/assessment/types'
import type { SessionLog } from '@/domain/session/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'
import { initializePersistence } from '@/infrastructure/persistence/initialize'

const tracked: LliureDatabase[] = []

function uniqueName(): string {
  return `lliure-test-${Math.random().toString(36).slice(2)}`
}

function track(db: LliureDatabase): LliureDatabase {
  tracked.push(db)
  return db
}

function freshDb(): LliureDatabase {
  return track(new LliureDatabase(uniqueName()))
}

afterEach(async () => {
  await Promise.all(tracked.splice(0).map((db) => db.delete()))
})

const session: SessionLog = {
  id: 's1',
  templateId: 'morning-7',
  startedAt: '2026-10-09T07:00:00.000Z',
  plannedItems: [],
  completedItems: [],
}

const assessment: AssessmentResult = {
  id: 'a1',
  protocolId: 'knee-to-wall',
  protocolVersion: 1,
  performedAt: '2026-10-09T07:05:00.000Z',
  side: 'left',
  value: 10,
  unit: 'cm',
  pain: 0,
  warmedUp: false,
}

describe('persistence', () => {
  it('serves content without touching the database', async () => {
    const repos = createRepositories(freshDb())
    expect(await repos.exercises.list()).toHaveLength(94)
    expect(await repos.routines.listTemplates()).toHaveLength(40)
  })

  it('persists data across a reopen', async () => {
    const name = uniqueName()
    const first = track(new LliureDatabase(name))
    await initializePersistence(first, '1.0.0')
    const repos = createRepositories(first)
    await repos.sessions.save(session)
    first.close()

    const second = track(new LliureDatabase(name))
    const reopened = createRepositories(second)
    const loaded = await reopened.sessions.list()
    expect(loaded.map((log) => log.id)).toEqual(['s1'])
  })

  it('exports and re-imports a backup, keeping a safety copy', async () => {
    const db = freshDb()
    await initializePersistence(db, '1.0.0')
    const repos = createRepositories(db)
    await repos.sessions.save(session)
    await repos.assessments.save(assessment)
    await repos.settings.save({
      theme: 'dark',
      locale: 'ca',
      haptics: true,
      sound: true,
      voice: false,
    })

    const bundle = await repos.exportImport.exportBundle()
    expect(bundle.app).toBe('lliure')
    expect(bundle.data.sessions).toHaveLength(1)
    expect(bundle.data.assessments).toHaveLength(1)
    expect(bundle.data.settings[0]?.locale).toBe('ca')

    await repos.sessions.remove('s1')
    const result = await repos.exportImport.importBundle(bundle, {
      createBackup: true,
    })

    expect(result.imported).toBeGreaterThan(0)
    // El backup se toma tras borrar: refleja el estado previo a importar.
    expect(result.backup?.data.sessions).toHaveLength(0)
    expect(await repos.sessions.list()).toHaveLength(1)
    expect(await repos.assessments.list()).toHaveLength(1)
    expect((await repos.settings.get())?.locale).toBe('ca')
  })

  it('import replaces existing data (destructive)', async () => {
    const db = freshDb()
    await initializePersistence(db, '1.0.0')
    const repos = createRepositories(db)
    await repos.sessions.save(session)

    const empty = await repos.exportImport.exportBundle()
    await repos.sessions.save({ ...session, id: 's2' })
    expect(await repos.sessions.list()).toHaveLength(2)

    await repos.exportImport.importBundle({
      ...empty,
      data: { ...empty.data, sessions: [] },
    })
    expect(await repos.sessions.list()).toHaveLength(0)
  })

  it('rejects an export from a newer schema version', async () => {
    const repos = createRepositories(freshDb())
    const bundle = await repos.exportImport.exportBundle()
    await expect(
      repos.exportImport.importBundle({
        ...bundle,
        schemaVersion: bundle.schemaVersion + 1,
      }),
    ).rejects.toThrow()
  })

  it('records migrations and content version idempotently', async () => {
    const db = freshDb()
    await initializePersistence(db, '1.0.0')
    await initializePersistence(db, '1.0.0')

    const migrations = await db.meta.get('appliedMigrations')
    expect(migrations && JSON.parse(migrations.value)).toEqual([
      '001_initial',
      '002_active_session',
      '003_reminders',
      '004_multisport_profile',
      '005_breathing',
    ])

    const content = await db.meta.get('contentVersion')
    expect(content?.value).toBe('1.0.0')
  })
})
