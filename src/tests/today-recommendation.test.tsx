import 'fake-indexeddb/auto'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { UserProfile } from '@/domain/profile/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

const profile: UserProfile = {
  id: 'u1',
  sports: ['crossfit'],
  weeklySessions: { crossfit: 3, kickboxing: 0, mma: 0, hiking: 0 },
  trainingDays: ['mon', 'wed', 'fri'],
  doubleDays: [],
  goals: ['general-mobility'],
  equipment: ['none', 'wall'],
  sensitiveRegions: [],
  preferredSessionMinutes: 20,
  locale: 'es',
}

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-today-reco-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderToday(saved: UserProfile = profile) {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  await repositories.profile.save(saved)
  const router = createMemoryRouter(routes, { initialEntries: ['/today'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  await screen.findByRole('button', { name: 'Iniciar rutina' })
  return repositories
}

describe('today recommendation card', () => {
  it('shows a single primary action', async () => {
    await renderToday()
    expect(
      screen.getAllByRole('button', { name: 'Iniciar rutina' }),
    ).toHaveLength(1)
  })

  it('opens the reasons in a sheet', async () => {
    await renderToday()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: '¿Por qué esta sesión?' }),
    )
    const sheet = await screen.findByRole('dialog')
    expect(
      within(sheet).getByRole('heading', { name: '¿Por qué esta rutina?' }),
    ).toBeInTheDocument()
  })

  it('opens the alternatives in the same sheet', async () => {
    await renderToday()
    const other = screen.getByRole('button', { name: /^Otra opción/ })
    await userEvent.click(other)
    const sheet = await screen.findByRole('dialog')
    expect(sheet).toBeInTheDocument()
  })

  it('keeps the safety banner outside the sheet', async () => {
    await renderToday()
    await userEvent.click(
      screen.getByRole('button', { name: 'Contarlo con detalle' }),
    )
    const form = await screen.findByRole('dialog')
    await userEvent.click(
      within(form).getByRole('button', { name: 'Dolor agudo' }),
    )
    await userEvent.click(
      within(form).getByRole('button', { name: 'Obtener recomendación' }),
    )
    expect(
      await screen.findByText('Detente y busca valoración'),
    ).toBeInTheDocument()

    const why = screen.queryByRole('button', { name: '¿Por qué esta sesión?' })
    if (why) {
      await userEvent.click(why)
      const sheet = await screen.findByRole('dialog')
      expect(
        within(sheet).queryByText('Detente y busca valoración'),
      ).not.toBeInTheDocument()
    }
    expect(screen.getByText('Detente y busca valoración')).toBeInTheDocument()
  })

  it('gives the minutes chosen in the adjust sheet, not the usual ones', async () => {
    await renderToday({ ...profile, preferredSessionMinutes: 5 })
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    const sheet = await screen.findByRole('dialog')
    await userEvent.click(within(sheet).getByRole('button', { name: '10 min' }))
    const hint = within(sheet).getByText(/ejercicios$/)
    const minutes = Number(/(\d+) min/.exec(hint.textContent ?? '')?.[1])
    expect(minutes).toBeGreaterThanOrEqual(8)
  })
})
