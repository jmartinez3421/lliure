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

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderToday() {
  await i18n.changeLanguage('es')
  const db = new LliureDatabase(
    `lliure-checkin-button-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.profile.save(profile)
  const router = createMemoryRouter(routes, { initialEntries: ['/today'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return repositories
}

describe('check-in button', () => {
  it('opens the form as a sheet', async () => {
    await renderToday()
    await userEvent.click(
      await screen.findByRole('button', { name: '¿Cómo te encuentras hoy?' }),
    )
    const sheet = await screen.findByRole('dialog')
    expect(
      within(sheet).getByRole('button', { name: 'Obtener recomendación' }),
    ).toBeInTheDocument()
  })

  it('does not save when the sheet is cancelled', async () => {
    const repositories = await renderToday()
    await userEvent.click(
      await screen.findByRole('button', { name: '¿Cómo te encuentras hoy?' }),
    )
    const sheet = await screen.findByRole('dialog')
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'Cancelar' }),
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '¿Cómo te encuentras hoy?' }),
    ).toBeInTheDocument()
    expect(await repositories.checkIns.list()).toHaveLength(0)
  })

  it('sits right after the session card, before the week summary', async () => {
    await renderToday()
    const checkIn = await screen.findByRole('button', {
      name: '¿Cómo te encuentras hoy?',
    })
    const week = screen.getByText('Semana')
    expect(
      checkIn.compareDocumentPosition(week) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('switches to the done state after submitting', async () => {
    await renderToday()
    await userEvent.click(
      await screen.findByRole('button', { name: '¿Cómo te encuentras hoy?' }),
    )
    const sheet = await screen.findByRole('dialog')
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'Obtener recomendación' }),
    )

    expect(
      await screen.findByRole('button', { name: /Check-in hecho/ }),
    ).toBeInTheDocument()
  })
})
