import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import type { ExportBundle } from '@/application/ports/export-import'
import { crystalBalance, type GamificationEvent } from '@/domain/gamification'
import type {
  PersistedWellness,
  WellnessSessionLog,
} from '@/domain/wellness/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: Dexie[] = []
const name = () => `lliure-game-${Math.random().toString(36).slice(2)}`

function open(databaseName = name()) {
  const db = new LliureDatabase(databaseName)
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

const quest: GamificationEvent = {
  id: 'quest:2026-11-01:move-5',
  kind: 'quest',
  at: '2026-11-01T12:00:00.000Z',
  crystals: 5,
}
const bandana: GamificationEvent = {
  id: 'purchase:red-bandana',
  kind: 'purchase',
  at: '2026-11-02T12:00:00.000Z',
  itemId: 'red-bandana',
  cost: 60,
}
const wellness: WellnessSessionLog = {
  id: 'w1',
  kind: 'meditation',
  slug: 'body-scan',
  startedAt: '2026-11-01T20:00:00.000Z',
  completedAt: '2026-11-01T20:05:00.000Z',
  minutes: 5,
  completed: true,
}
const active: PersistedWellness = {
  config: {
    sessionId: 'w2',
    kind: 'timer',
    slug: 'arctic-timer',
    seconds: 600,
  },
  startedAt: '2026-11-01T20:00:00.000Z',
  elapsedMs: 90_000,
}

describe('persistencia del juego y de Calma', () => {
  it('guardar dos veces el mismo evento no lo duplica', async () => {
    const repositories = open()
    await repositories.gamification.save(quest)
    await repositories.gamification.save(quest)
    expect(await repositories.gamification.list()).toEqual([quest])
    await repositories.gamification.clear()
    expect(await repositories.gamification.list()).toEqual([])
  })

  it('guarda las prácticas y la que está en curso', async () => {
    const repositories = open()
    await repositories.wellness.saveSession(wellness)
    expect(await repositories.wellness.listSessions()).toEqual([wellness])
    await repositories.wellness.clearSessions()
    expect(await repositories.wellness.listSessions()).toEqual([])

    expect(await repositories.activeWellness.load()).toBeUndefined()
    await repositories.activeWellness.save(active)
    expect(await repositories.activeWellness.load()).toEqual(active)
    await repositories.activeWellness.clear()
    expect(await repositories.activeWellness.load()).toBeUndefined()
  })

  it('sube desde la v13 sin perder datos', async () => {
    const databaseName = name()
    const legacy = new Dexie(databaseName)
    legacy.version(13).stores({
      sessions: 'id, startedAt, templateId',
      breathingSessions: 'id, startedAt, mode',
    })
    await legacy
      .table('sessions')
      .put({ id: 's1', startedAt: '', plannedItems: [], completedItems: [] })
    legacy.close()

    const repositories = open(databaseName)
    expect(await repositories.sessions.list()).toHaveLength(1)
    expect(await repositories.gamification.list()).toEqual([])
  })
})

it('la v15 retira la respiración a medias y conserva el historial', async () => {
  const databaseName = name()
  const legacy = new Dexie(databaseName)
  legacy.version(14).stores({
    breathingSessions: 'id, startedAt, mode',
    activeBreathing: 'id',
  })
  await legacy.table('activeBreathing').put({ id: 'active-breathing' })
  await legacy
    .table('breathingSessions')
    .put({ id: 'b1', startedAt: '2026-01-01', mode: 'box', minutes: 3 })
  legacy.close()

  const repositories = open(databaseName)
  expect(await repositories.breathing.listSessions()).toHaveLength(1)
  const db = databases.at(-1)!
  expect(db.tables.map((table) => table.name)).not.toContain('activeBreathing')
})

describe('exportación v4', () => {
  it('lleva el juego y Calma a otro dispositivo', async () => {
    const source = open()
    await source.gamification.save(quest)
    await source.gamification.save(bandana)
    await source.wellness.saveSession(wellness)
    const bundle = await source.exportImport.exportBundle()
    expect(bundle.schemaVersion).toBe(4)

    const target = open()
    await target.exportImport.importBundle(bundle)
    expect(await target.gamification.list()).toHaveLength(2)
    expect(await target.wellness.listSessions()).toEqual([wellness])
  })

  it('fusionar dos veces no regala cristales', async () => {
    const repositories = open()
    await repositories.gamification.save(quest)
    const bundle = await repositories.exportImport.exportBundle()
    await repositories.exportImport.importBundle(bundle, { mode: 'merge' })
    await repositories.exportImport.importBundle(bundle, { mode: 'merge' })
    expect(crystalBalance(await repositories.gamification.list())).toBe(5)
  })

  it('fusionar una copia v3 conserva lo ganado', async () => {
    const repositories = open()
    await repositories.gamification.save(quest)
    await repositories.exportImport.importBundle(
      {
        app: 'lliure',
        schemaVersion: 3,
        contentVersion: '1',
        exportedAt: '',
        data: { sessions: [] },
      } as unknown as ExportBundle,
      { mode: 'merge' },
    )
    expect(await repositories.gamification.list()).toEqual([quest])
  })

  it('el borrado total también vacía el juego y Calma', async () => {
    const repositories = open()
    await repositories.gamification.save(quest)
    await repositories.wellness.saveSession(wellness)
    await repositories.activeWellness.save(active)
    await repositories.exportImport.clearAll()
    expect(await repositories.gamification.list()).toEqual([])
    expect(await repositories.wellness.listSessions()).toEqual([])
    expect(await repositories.activeWellness.load()).toBeUndefined()
  })
})
