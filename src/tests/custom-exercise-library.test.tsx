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
    `lliure-library-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function customExercise(name = 'Mi movilidad') {
  return buildCustomExercise(
    {
      name: { es: name },
      summary: { es: 'Movilidad suave' },
      instructions: { es: ['Paso uno'] },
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

describe('custom exercise library', () => {
  it('lists, filters, opens and deletes a custom exercise with cascade', async () => {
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

    const router = createMemoryRouter(routes, {
      initialEntries: ['/exercises'],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    expect(await screen.findByText('Mi movilidad')).toBeInTheDocument()
    expect(screen.getByText('Propio')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    const filterDrawer = await screen.findByRole('dialog')
    await userEvent.click(
      within(filterDrawer).getByRole('button', { name: 'Solo míos' }),
    )
    await userEvent.click(
      within(filterDrawer).getByRole('button', { name: /^Ver / }),
    )
    expect(screen.getByText('Mi movilidad')).toBeInTheDocument()
    expect(
      screen.queryByText('Rodilla a la pared en carga'),
    ).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Mi movilidad' }))
    expect(
      await screen.findByText('Ejercicio propio · no revisado'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Editar ejercicio' }),
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Borrar ejercicio' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/También se quitará/)).toBeInTheDocument()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(async () => {
      expect(await repositories.exercises.listCustom()).toEqual([])
    })
    expect((await repositories.routines.listCustom())[0]?.items).toEqual([])
    expect(await repositories.favorites.list()).toEqual([])
  })

  it('falls back to Spanish when the Catalan translation is missing', async () => {
    const repositories = makeRepositories()
    await repositories.exercises.saveCustom(customExercise('Solo en español'))
    await i18n.changeLanguage('ca')
    const router = createMemoryRouter(routes, {
      initialEntries: ['/exercises'],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )
    expect(await screen.findByText('Solo en español')).toBeInTheDocument()
    await i18n.changeLanguage('es')
  })
})
