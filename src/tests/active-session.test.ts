import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import type { PersistedPlayer } from '@/domain/session/player'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeDb(name = `lliure-active-${Math.random().toString(36).slice(2)}`) {
  const db = new LliureDatabase(name)
  databases.push(db)
  return db
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

const snapshot: PersistedPlayer = {
  plan: {
    sessionId: 's1',
    titleKey: 'recommendation.routine.primary',
    items: [
      {
        kind: 'exercise',
        exerciseId: 'knee-to-wall',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 10,
          unit: 'reps',
          perSide: true,
        },
      },
    ],
  },
  status: 'running',
  stepIndex: 1,
  remainingMs: 5_000,
  savedAtMs: 1_000,
}

describe('active session store', () => {
  it('saves, loads and clears the active session', async () => {
    const repositories = createRepositories(makeDb())
    expect(await repositories.activeSession.load()).toBeUndefined()

    await repositories.activeSession.save(snapshot)
    expect(await repositories.activeSession.load()).toEqual(snapshot)

    await repositories.activeSession.clear()
    expect(await repositories.activeSession.load()).toBeUndefined()
  })

  it('survives a reopen so the session can be restored', async () => {
    const name = `lliure-active-${Math.random().toString(36).slice(2)}`
    const first = makeDb(name)
    await createRepositories(first).activeSession.save(snapshot)
    first.close()

    const second = makeDb(name)
    expect(await createRepositories(second).activeSession.load()).toEqual(
      snapshot,
    )
  })
})
