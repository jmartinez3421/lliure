import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { UserProfile } from '@/domain/profile/types'
import { baselineCheckIn } from '@/domain/session/checkin'
import type { DailyCheckIn } from '@/domain/session/types'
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

async function renderToday(checkIn?: DailyCheckIn) {
  await i18n.changeLanguage('es')
  const db = new LliureDatabase(
    `lliure-quick-checkin-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.profile.save(profile)
  if (checkIn) await repositories.checkIns.save(checkIn)
  const router = createMemoryRouter(routes, { initialEntries: ['/'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return repositories
}

const chip = (name: string) => screen.findByRole('button', { name })

describe('check-in de un toque', () => {
  it('guarda y marca el chip elegido', async () => {
    const repositories = await renderToday()
    await userEvent.click(await chip('Oxidado'))
    expect(await chip('Oxidado')).toHaveAttribute('aria-pressed', 'true')
    await waitFor(async () => {
      expect(await repositories.checkIns.list()).toMatchObject([
        { stiffness: 8 },
      ])
    })
  })

  it('dos chips seguidos dejan un solo registro, el último', async () => {
    const repositories = await renderToday()
    await userEvent.click(await chip('Oxidado'))
    await userEvent.click(await chip('Fundido'))
    expect(await chip('Oxidado')).toHaveAttribute('aria-pressed', 'false')
    await waitFor(async () => {
      const saved = await repositories.checkIns.list()
      expect(saved).toHaveLength(1)
      expect(saved[0]).toMatchObject({ fatigue: 6, stiffness: 0 })
    })
  })

  it('«Molestia puntual» abre el formulario completo y no guarda al cerrar', async () => {
    const repositories = await renderToday()
    await userEvent.click(await chip('Molestia puntual'))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText('Zonas con dolor')).toBeInTheDocument()
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'Cancelar' }),
    )
    expect(await repositories.checkIns.list()).toHaveLength(0)
  })

  it('no borra un dolor registrado al tocar otro chip', async () => {
    const painful: DailyCheckIn = {
      ...baselineCheckIn({
        id: 'c1',
        createdAt: new Date().toISOString(),
        availableMinutes: 20,
      }),
      pain: 4,
      painRegions: ['knee'],
    }
    const repositories = await renderToday(painful)
    expect(await chip('Molestia puntual')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(await chip('A tope'))
    expect(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Obtener recomendación',
      }),
    ).toBeInTheDocument()
    expect(await repositories.checkIns.list()).toMatchObject([
      { id: 'c1', pain: 4, painRegions: ['knee'] },
    ])
  })

  it('permite empezar sin tocar ningún chip', async () => {
    await renderToday()
    expect(await chip('Iniciar rutina')).toBeEnabled()
  })

  it('va antes de la rutina recomendada', async () => {
    await renderToday()
    const start = await chip('Iniciar rutina')
    expect(
      (await chip('A tope')).compareDocumentPosition(start) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('el aviso de sesión modificada no desplaza los chips', async () => {
    await renderToday()
    await userEvent.click(await chip('Fundido'))
    const banner = await screen.findByText('Sesión modificada')
    expect(
      (await chip('Fundido')).compareDocumentPosition(banner) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})
