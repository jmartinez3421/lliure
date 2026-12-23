import 'fake-indexeddb/auto'
import { render, screen, within, waitFor } from '@testing-library/react'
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

async function renderRoutines(customs: CustomRoutine[] = []) {
  await i18n.changeLanguage('es')
  const db = new LliureDatabase(
    `lliure-routines-ui-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  for (const routine of customs) {
    await repositories.routines.saveCustom(routine)
  }
  const router = createMemoryRouter(routes, { initialEntries: ['/routines'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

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

describe('routines page', () => {
  it('is reachable as a tab and keeps the search field', async () => {
    await renderRoutines()
    expect(
      await screen.findByRole('tab', { name: 'Rutinas', selected: true }),
    ).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Programas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Crear' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('filters both sections with the search field', async () => {
    await renderRoutines([custom])
    await screen.findByText('Mi rutina de cadera')

    await userEvent.type(screen.getByRole('searchbox'), 'cadera')
    expect(screen.getByText('Mi rutina de cadera')).toBeInTheDocument()
    expect(
      screen.queryByText('Movilidad matinal breve'),
    ).not.toBeInTheDocument()
  })

  it('switches sections with the segment', async () => {
    await renderRoutines([custom])
    await screen.findByText('Mi rutina de cadera')

    const segment = screen.getByRole('group', { name: 'Tipo de rutina' })
    await userEvent.click(
      within(segment).getByRole('button', { name: 'Plantillas' }),
    )
    expect(
      within(segment).getByRole('button', { name: 'Plantillas' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggles a favourite without leaving the page', async () => {
    await renderRoutines([custom])
    await screen.findByText('Mi rutina de cadera')
    const star = screen.getAllByRole('button', {
      name: 'Añadir a favoritos',
    })[0]!
    await userEvent.click(star)
    // El favorito se marca cuando termina de guardarse.
    await waitFor(() => expect(star).toHaveAttribute('aria-pressed', 'true'))
  })

  it('agrupa las plantillas en colecciones que se abren enteras', async () => {
    await renderRoutines()
    const heading = await screen.findByRole('heading', { name: 'Zona a zona' })
    const collection = heading.closest('section')!
    const shown = within(collection).getAllByRole('listitem').length
    const all = within(collection).getByRole('button', {
      name: /^Ver las \d+$/,
    })
    const total = Number(all.textContent!.match(/\d+/)![0])
    expect(total).toBeGreaterThan(shown)

    await userEvent.click(all)
    const opened = screen
      .getByRole('heading', { name: 'Zona a zona' })
      .closest('section')!
    expect(within(opened).getAllByRole('link')).toHaveLength(total)
    expect(screen.queryByRole('heading', { name: 'De sol a luna' })).toBeNull()

    await userEvent.click(
      screen.getByRole('button', { name: 'Todas las colecciones' }),
    )
    expect(
      screen.getByRole('heading', { name: 'De sol a luna' }),
    ).toBeInTheDocument()
  })
})
