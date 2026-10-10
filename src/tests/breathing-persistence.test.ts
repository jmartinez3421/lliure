import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'
import { initializePersistence } from '@/infrastructure/persistence/initialize'

const databases: LliureDatabase[] = []

function freshDb(
  name = `lliure-breathing-${Math.random().toString(36).slice(2)}`,
) {
  const db = new LliureDatabase(name)
  databases.push(db)
  return db
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

const preset: CustomBreathingPreset = {
  id: 'p1',
  name: 'Calma nocturna',
  pattern: {
    inhaleSeconds: 4,
    holdInSeconds: 2,
    exhaleSeconds: 6,
    holdOutSeconds: 0,
  },
  cycles: 12,
  createdAt: '2026-10-09T20:00:00.000Z',
  updatedAt: '2026-10-09T20:00:00.000Z',
}

const session: BreathingSessionLog = {
  id: 's1',
  mode: 'custom',
  custom: true,
  presetId: 'p1',
  presetName: 'Calma nocturna',
  startedAt: '2026-10-09T20:05:00.000Z',
  completedAt: '2026-10-09T20:08:00.000Z',
  minutes: 3,
  cyclesCompleted: 12,
  cyclesPlanned: 12,
  completed: true,
}

describe('breathing persistence', () => {
  it('saves, lists and deletes custom presets', async () => {
    const repositories = createRepositories(freshDb())
    expect(await repositories.breathing.listPresets()).toHaveLength(0)

    await repositories.breathing.savePreset(preset)
    expect(await repositories.breathing.listPresets()).toEqual([preset])

    await repositories.breathing.deletePreset('p1')
    expect(await repositories.breathing.listPresets()).toHaveLength(0)
  })

  it('stores sessions (complete and partial) newest first', async () => {
    const repositories = createRepositories(freshDb())
    await repositories.breathing.saveSession(session)
    await repositories.breathing.saveSession({
      ...session,
      id: 's2',
      completed: false,
      completedAt: undefined,
      startedAt: '2026-10-10T07:00:00.000Z',
      minutes: 1,
      cyclesCompleted: 2,
      cyclesPlanned: 12,
    })

    const sessions = await repositories.breathing.listSessions()
    expect(sessions.map((item) => item.id)).toEqual(['s2', 's1'])
    expect(sessions[1]?.completed).toBe(true)
    expect(sessions[0]?.completed).toBe(false)
  })

  it('survives a reopen', async () => {
    const name = `lliure-breathing-${Math.random().toString(36).slice(2)}`
    const first = freshDb(name)
    await initializePersistence(first, '1.0.0')
    await createRepositories(first).breathing.savePreset(preset)
    first.close()

    const second = freshDb(name)
    expect(await createRepositories(second).breathing.listPresets()).toEqual([
      preset,
    ])
  })

  it('round-trips presets and sessions through export/import', async () => {
    const db = freshDb()
    await initializePersistence(db, '1.0.0')
    const repositories = createRepositories(db)
    await repositories.breathing.savePreset(preset)
    await repositories.breathing.saveSession(session)

    const bundle = await repositories.exportImport.exportBundle()
    expect(bundle.data.breathingPresets).toHaveLength(1)
    expect(bundle.data.breathingSessions).toHaveLength(1)

    await repositories.breathing.deletePreset('p1')
    await repositories.breathing.removeSession('s1')
    await repositories.exportImport.importBundle(bundle)

    expect(await repositories.breathing.listPresets()).toEqual([preset])
    expect(await repositories.breathing.listSessions()).toEqual([session])
  })
})
