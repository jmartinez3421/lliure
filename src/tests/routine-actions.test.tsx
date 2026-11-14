import 'fake-indexeddb/auto'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { CustomRoutine } from '@/domain/profile/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

const custom: CustomRoutine = {
  id: 'routine-propia',
  name: { es: 'Mi rutina de cadera' },
  items: [
    {
      kind: 'exercise',
      exerciseId: 'cat-camel',
      prescription: {
        mode: 'reps',
        sets: 1,
        value: 6,
        unit: 'reps',
        perSide: false,
      },
    },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

async function renderRoutine(path: string, customs: CustomRoutine[] = []) {
  await i18n.changeLanguage('es')
  const db = new LliureDatabase(
    `lliure-routine-actions-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  for (const routine of customs) {
    await repositories.routines.saveCustom(routine)
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { router, repositories }
}

describe('routine detail actions', () => {
  it('moves edit and delete into the lateral menu of own routines', async () => {
    await renderRoutine('/routines/routine-propia', [custom])
    await screen.findByRole('heading', {
      level: 1,
      name: 'Mi rutina de cadera',
    })

    expect(
      screen.queryByRole('link', { name: 'Editar' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Opciones de la rutina' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('link', { name: 'Editar' }),
    ).toHaveAttribute('href', '/routines/routine-propia/edit')
    expect(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    ).toBeInTheDocument()
  })

  it('deletes the routine after confirming in the shared dialog', async () => {
    const { repositories } = await renderRoutine('/routines/routine-propia', [
      custom,
    ])
    await screen.findByRole('heading', {
      level: 1,
      name: 'Mi rutina de cadera',
    })

    await userEvent.click(
      screen.getByRole('button', { name: 'Opciones de la rutina' }),
    )
    const menu = await screen.findByRole('dialog')
    await userEvent.click(
      within(menu).getByRole('button', { name: 'Eliminar' }),
    )

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByText(/sesiones ya registradas no cambian/i),
    ).toBeInTheDocument()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    )

    await screen.findByRole('heading', { level: 1, name: 'Rutinas' })
    expect(await repositories.routines.listCustom()).toEqual([])
  })

  it('keeps the menu hidden for template routines', async () => {
    await renderRoutine('/routines/morning-brief')
    await screen.findByRole('heading', { level: 1 })

    expect(
      screen.queryByRole('button', { name: 'Opciones de la rutina' }),
    ).not.toBeInTheDocument()
  })
})
