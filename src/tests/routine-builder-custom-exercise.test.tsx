import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-builder-custom-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

describe('routine builder custom exercise', () => {
  it('creates an exercise without losing the routine draft', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const router = createMemoryRouter(routes, {
      initialEntries: ['/routines/new'],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    await userEvent.type(
      await screen.findByLabelText('Buscar ejercicio para añadir'),
      'carga',
    )
    await userEvent.click(
      await screen.findByRole('button', {
        name: /Rodilla a la pared en carga/,
      }),
    )
    expect(
      screen.queryByRole('button', { name: 'Crear ejercicio propio' }),
    ).toBeNull()
    await userEvent.type(
      await screen.findByLabelText('Buscar ejercicio para añadir'),
      'carga',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Crear ejercicio propio' }),
    )

    await userEvent.type(
      await screen.findByLabelText('Nombre ES'),
      'Mi ejercicio',
    )
    await userEvent.type(screen.getByLabelText('Resumen ES'), 'Resumen')
    await userEvent.type(screen.getByLabelText('Instrucciones ES'), 'Paso')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Rodilla' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Estático' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar ejercicio' }),
    )

    expect(await screen.findAllByText('Mi ejercicio')).not.toHaveLength(0)
    expect(
      screen.getAllByText(/Rodilla a la pared en carga/).length,
    ).toBeGreaterThan(0)

    await userEvent.type(await screen.findByLabelText('Nombre'), 'Rutina')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    const [routine] = await repositories.routines.listCustom()
    expect(routine?.items).toHaveLength(2)
  })
})
