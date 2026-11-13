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
    `lliure-builder-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

describe('routine builder', () => {
  it('creates a custom routine and saves it', async () => {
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

    await userEvent.type(await screen.findByLabelText('Nombre'), 'Mi rutina')
    await userEvent.type(
      await screen.findByLabelText('Buscar ejercicio para añadir'),
      'carga',
    )
    await userEvent.click(
      await screen.findByRole('button', {
        name: /Rodilla a la pared en carga/,
      }),
    )
    expect(screen.getByText('Vista previa')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    const customs = await repositories.routines.listCustom()
    expect(customs).toHaveLength(1)
    expect(customs[0]?.name.es).toBe('Mi rutina')
    expect(customs[0]?.items).toHaveLength(1)
    const prescription = customs[0]?.items[0]?.prescription
    expect(prescription?.restSeconds).toBeUndefined()
    expect(prescription?.tempo).toBeUndefined()
    expect(prescription?.targetRpe).toBeUndefined()
  })

  it('adapts a template preserving the localized name and kind', async () => {
    await i18n.changeLanguage('ca')
    const repositories = makeRepositories()
    const router = createMemoryRouter(routes, {
      initialEntries: ['/routines/new?from=morning-brief'],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    const nameInput = await screen.findByLabelText('Nom')
    expect(nameInput).toHaveValue('Mobilitat matinal breu')
    await userEvent.click(screen.getByRole('button', { name: 'Desa' }))

    const customs = await repositories.routines.listCustom()
    expect(customs).toHaveLength(1)
    expect(customs[0]?.name.ca).toBe('Mobilitat matinal breu')
    expect(customs[0]?.kind).toBe('morning')
    expect(customs[0]?.items.length).toBeGreaterThan(0)
    await i18n.changeLanguage('es')
  })
})
