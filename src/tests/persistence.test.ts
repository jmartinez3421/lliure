import 'fake-indexeddb/auto'
import Dexie, { type Table } from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import type { AssessmentResult } from '@/domain/assessment/types'
import type { Restriction } from '@/domain/profile/types'
import type { SessionLog } from '@/domain/session/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import {
  LliureDatabase,
  SCHEMA_VERSION,
  type StoredSettings,
} from '@/infrastructure/persistence/dexie/db'
import { initializePersistence } from '@/infrastructure/persistence/initialize'

/**
 * Base "legacy" en v5 para probar la migración 006 sin un binario antiguo.
 * Replica el conjunto de tablas vigente en v5.
 */
class LegacyDatabase extends Dexie {
  sessions!: Table<SessionLog, string>
  restrictions!: Table<Restriction, string>
  settings!: Table<StoredSettings, string>
  constructor(name: string) {
    super(name)
    this.version(5).stores({
      sessions: 'id, startedAt, templateId',
      checkIns: 'id, createdAt',
      assessments: 'id, protocolId, performedAt',
      profiles: 'id',
      weeklyPlans: 'id, weekStart',
      customRoutines: 'id, updatedAt',
      favorites: 'id, refType, refId',
      restrictions: 'id, region',
      settings: 'id',
      meta: 'key',
      activeSessions: 'id',
      reminders: 'id',
      breathingPresets: 'id, updatedAt',
      breathingSessions: 'id, startedAt, mode',
      programs: 'id',
    })
  }
}

const tracked: Dexie[] = []

function uniqueName(): string {
  return `lliure-test-${Math.random().toString(36).slice(2)}`
}

function track<T extends Dexie>(db: T): T {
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
    expect(await repos.exercises.list()).toHaveLength(118)
    expect(await repos.routines.listTemplates()).toHaveLength(45)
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
      '006_session_integrity',
      '007_restriction_strategy',
      '008_program_enrollment',
      '009_weekly_goal',
      '010_active_breathing',
      '011_analytics',
      '012_reduced_motion',
      '013_custom_exercises',
      '014_gamification_and_wellness',
    ])

    const content = await db.meta.get('contentVersion')
    expect(content?.value).toBe('1.0.0')
  })

  it('migrates legacy session logs to completionConfidence legacy-assumed', async () => {
    const name = uniqueName()
    const legacy = track(new LegacyDatabase(name))
    await legacy.open()
    await legacy.sessions.put({ ...session, id: 'legacy-1' })
    legacy.close()

    const db = track(new LliureDatabase(name))
    await db.open()
    const stored = await db.sessions.get('legacy-1')
    expect(stored?.completionConfidence).toBe('legacy-assumed')
  })

  it('does not overwrite an exact completionConfidence on upgrade', async () => {
    const name = uniqueName()
    const legacy = track(new LegacyDatabase(name))
    await legacy.open()
    await legacy.sessions.put({
      ...session,
      id: 'exact-1',
      completionConfidence: 'exact',
    })
    legacy.close()

    const db = track(new LliureDatabase(name))
    await db.open()
    expect((await db.sessions.get('exact-1'))?.completionConfidence).toBe(
      'exact',
    )
  })

  it('stores the active program enrollment', async () => {
    const repositories = createRepositories(freshDb())
    expect(await repositories.program.get()).toBeUndefined()
    const enrollment = {
      id: 'e1',
      programId: 'program-ankle-squat',
      programVersion: 1,
      startedAt: '2026-01-01T00:00:00.000Z',
      days: [],
    }
    await repositories.program.save(enrollment)
    expect(await repositories.program.get()).toEqual(enrollment)
    await repositories.program.clear()
    expect(await repositories.program.get()).toBeUndefined()
  })

  it('stores analytics events', async () => {
    const repositories = createRepositories(freshDb())
    expect(await repositories.analytics.list()).toHaveLength(0)
    await repositories.analytics.add({
      id: 'a1',
      name: 'reason_opened',
      at: '2026-01-01T00:00:00.000Z',
      event: { name: 'reason_opened' },
    })
    expect(await repositories.analytics.list()).toHaveLength(1)
    await repositories.analytics.clear()
    expect(await repositories.analytics.list()).toHaveLength(0)
  })

  it('stores the active breathing snapshot', async () => {
    const repositories = createRepositories(freshDb())
    expect(await repositories.activeBreathing.load()).toBeUndefined()
    const snapshot = {
      plan: {
        sessionId: 'b1',
        mode: 'box' as const,
        custom: false,
        pattern: {
          inhaleSeconds: 4,
          holdInSeconds: 4,
          exhaleSeconds: 4,
          holdOutSeconds: 4,
        },
        cycles: 4,
      },
      status: 'running' as const,
      stepIndex: 1,
      remainingMs: 2_000,
      savedAtMs: 1_000,
    }
    await repositories.activeBreathing.save(snapshot)
    expect(await repositories.activeBreathing.load()).toEqual(snapshot)
    await repositories.activeBreathing.clear()
    expect(await repositories.activeBreathing.load()).toBeUndefined()
  })

  it('backfills the weekly goal on upgrade', async () => {
    const name = uniqueName()
    const legacy = track(new LegacyDatabase(name))
    await legacy.open()
    await legacy.settings.put({
      id: 'app',
      theme: 'dark',
      locale: 'es',
      haptics: true,
      sound: true,
      voice: false,
    })
    legacy.close()

    const db = track(new LliureDatabase(name))
    await db.open()
    const stored = await db.settings.get('app')
    expect(stored?.weeklyGoal).toEqual({ kind: 'sessions', target: 3 })
    expect(stored?.reducedMotion).toBe(false)
  })

  it('backfills the restriction strategy to avoid on upgrade', async () => {
    const name = uniqueName()
    const legacy = track(new LegacyDatabase(name))
    await legacy.open()
    await legacy.restrictions.put({ id: 'rest-1', region: 'knee', reason: 'x' })
    legacy.close()

    const db = track(new LliureDatabase(name))
    await db.open()
    expect((await db.restrictions.get('rest-1'))?.strategy).toBe('avoid')
  })

  it('restaura la sesión activa con lo ya ejecutado', async () => {
    const repositories = createRepositories(freshDb())
    const snapshot = {
      plan: { sessionId: 'p1', items: [], restSeconds: 5 } as never,
      status: 'paused' as const,
      stepIndex: 2,
      remainingMs: 1_000,
      savedAtMs: 1_000,
      records: [
        { stepIndex: 0, outcome: 'completed' as const, elapsedMs: 30_000 },
      ],
      substitutions: [{ itemIndex: 0, fromExerciseId: 'a', toExerciseId: 'b' }],
      startedAt: '2026-12-01T10:00:00.000Z',
    }
    await repositories.activeSession.save(snapshot)
    expect(await repositories.activeSession.load()).toEqual(snapshot)
  })

  it('actualiza la versión de esquema registrada al subir de versión', async () => {
    const db = freshDb()
    await db.open()
    await db.meta.put({ key: 'schemaVersion', value: '5' })
    await initializePersistence(db, '1.0.0')
    expect((await db.meta.get('schemaVersion'))?.value).toBe(
      String(SCHEMA_VERSION),
    )
  })
})
