import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { buildCustomExercise } from '@/domain/exercise/custom'
import type { CustomRoutine } from '@/domain/profile/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-data-custom-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function customExercise() {
  return buildCustomExercise(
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
}

function routineWith(exerciseId: string): CustomRoutine {
  return {
    id: 'routine-1',
    name: { es: 'Mi rutina' },
    items: [
      {
        kind: 'exercise',
        exerciseId,
        prescription: customExercise().defaultPrescription,
      },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('data custom exercises', () => {
  it('clears custom exercises and their references from the data screen', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const custom = customExercise()
    await repositories.exercises.saveCustom(custom)
    await repositories.routines.saveCustom(routineWith(custom.id))
    await repositories.favorites.add({
      id: 'fav-1',
      refType: 'exercise',
      refId: custom.id,
      createdAt: '2026-01-01T00:00:00.000Z',
    })

    const router = createMemoryRouter(routes, { initialEntries: ['/data'] })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ejercicios propios' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(async () => {
      expect(await repositories.exercises.listCustom()).toEqual([])
    })
    expect((await repositories.routines.listCustom())[0]?.items).toEqual([])
    expect(await repositories.favorites.list()).toEqual([])

    await userEvent.click(screen.getByRole('link', { name: 'Explorar' }))
    await userEvent.click(
      await screen.findByRole('tab', { name: 'Ejercicios' }),
    )
    expect(
      await screen.findByRole('searchbox', { name: 'Buscar ejercicio' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Ejercicio propio')).not.toBeInTheDocument()
  })
})
