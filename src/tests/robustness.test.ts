import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { weeklyAdherence } from '@/domain/progress/metrics'
import type { SessionLog } from '@/domain/session/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

function sessionAt(index: number): SessionLog {
  const startedMs = Date.UTC(2026, 0, 1) + index * 3_600_000
  return {
    id: `s-${index}`,
    startedAt: new Date(startedMs).toISOString(),
    completedAt: new Date(startedMs + 600_000).toISOString(),
    plannedItems: [],
    completedItems: [],
  }
}

const databases: LliureDatabase[] = []

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

describe('robustness with large histories', () => {
  it('stores and aggregates thousands of sessions', async () => {
    const db = new LliureDatabase(
      `lliure-large-${Math.random().toString(36).slice(2)}`,
    )
    databases.push(db)
    const repositories = createRepositories(db)

    const total = 1500
    const sessions = Array.from({ length: total }, (_, index) =>
      sessionAt(index),
    )
    await db.sessions.bulkPut(sessions)

    const list = await repositories.sessions.list()
    expect(list).toHaveLength(total)
    expect(
      weeklyAdherence(list, new Date('2026-12-31T00:00:00.000Z'), 4),
    ).toHaveLength(4)
  })
})
