import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import type { CustomRoutine } from '@/domain/profile/types'
import { buildCustomExercise } from '@/domain/exercise/custom'
import type {
  CustomExercise,
  CustomExerciseDraft,
} from '@/domain/exercise/custom'
import type { SessionLog } from '@/domain/session/types'
import { exercises } from '@/content'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-custom-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return { db, repositories: createRepositories(db) }
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function draft(name = 'Ejercicio propio'): CustomExerciseDraft {
  return {
    name: { es: name },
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
  }
}

function customExercise(id: string, name = 'Ejercicio propio'): CustomExercise {
  return buildCustomExercise(draft(name), {
    id,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  })
}

const contentExercise = exercises[0]!

const sessionWith = (customId: string): SessionLog => ({
  id: 'session-1',
  startedAt: '2026-01-02T00:00:00.000Z',
  plannedItems: [
    { exerciseId: customId, prescription: draft().defaultPrescription },
  ],
  completedItems: [
    {
      exerciseId: customId,
      prescription: draft().defaultPrescription,
      completedSets: 2,
      skipped: false,
    },
  ],
})

const routineWith = (ids: string[]): CustomRoutine => ({
  id: 'routine-1',
  name: { es: 'Mi rutina' },
  items: ids.map((exerciseId) => ({
    kind: 'exercise' as const,
    exerciseId,
    prescription: draft().defaultPrescription,
  })),
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

describe('custom exercise persistence', () => {
  it('keeps factory list untouched and stores custom exercises separately', async () => {
    const { repositories } = makeRepositories()
    expect(await repositories.exercises.list()).toHaveLength(118)
    expect(await repositories.exercises.listCustom()).toEqual([])

    await repositories.exercises.saveCustom(customExercise('custom-1'))

    expect(await repositories.exercises.listCustom()).toHaveLength(1)
    expect(await repositories.exercises.list()).toHaveLength(118)
    expect(
      (await repositories.exercises.getCustomById('custom-1'))?.name.es,
    ).toBe('Ejercicio propio')
  })

  it('updates an existing custom exercise', async () => {
    const { repositories } = makeRepositories()
    await repositories.exercises.saveCustom(customExercise('custom-1'))
    await repositories.exercises.saveCustom(
      customExercise('custom-1', 'Editado'),
    )
    const list = await repositories.exercises.listCustom()
    expect(list).toHaveLength(1)
    expect(list[0]?.name.es).toBe('Editado')
  })

  it('deletes an exercise and cleans routines and favorites, not sessions', async () => {
    const { repositories } = makeRepositories()
    const custom = customExercise('custom-1')
    await repositories.exercises.saveCustom(custom)
    await repositories.routines.saveCustom(
      routineWith([contentExercise.id, custom.id]),
    )
    await repositories.favorites.add({
      id: 'fav-1',
      refType: 'exercise',
      refId: custom.id,
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    await repositories.sessions.save(sessionWith(custom.id))

    await repositories.exercises.deleteCustom(custom.id)

    expect(await repositories.exercises.listCustom()).toEqual([])
    const [routine] = await repositories.routines.listCustom()
    expect(routine?.items).toHaveLength(1)
    expect(routine?.items[0]).toMatchObject({ exerciseId: contentExercise.id })
    expect(routine?.updatedAt).not.toBe('2026-01-01T00:00:00.000Z')
    expect(await repositories.favorites.list()).toEqual([])
    const sessions = await repositories.sessions.list()
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.completedItems[0]?.exerciseId).toBe(custom.id)
  })

  it('clears every custom exercise and all references', async () => {
    const { repositories } = makeRepositories()
    const first = customExercise('custom-1')
    const second = customExercise('custom-2')
    await repositories.exercises.saveCustom(first)
    await repositories.exercises.saveCustom(second)
    await repositories.routines.saveCustom(routineWith([first.id, second.id]))
    await repositories.favorites.add({
      id: 'fav-1',
      refType: 'exercise',
      refId: first.id,
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    await repositories.favorites.add({
      id: 'fav-2',
      refType: 'routine',
      refId: 'routine-1',
      createdAt: '2026-01-01T00:00:00.000Z',
    })

    await repositories.exercises.clearCustom()

    expect(await repositories.exercises.listCustom()).toEqual([])
    expect((await repositories.routines.listCustom())[0]?.items).toEqual([])
    expect(
      (await repositories.favorites.list()).map((item) => item.id),
    ).toEqual(['fav-2'])
  })
})
