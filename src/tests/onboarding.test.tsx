import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import {
  buildProfile,
  createDraft,
  setSportEnabled,
} from '@/features/onboarding/model'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-onboarding-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function renderOnboarding(repositories: ReturnType<typeof makeRepositories>) {
  const router = createMemoryRouter(routes, {
    initialEntries: ['/onboarding'],
  })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('onboarding flow', () => {
  it('creates a profile through the wizard and saves it', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    renderOnboarding(repositories)

    // Paso 1: límites.
    await userEvent.click(
      await screen.findByLabelText(/Entiendo que la app es educativa/),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    // Paso 2: deportes.
    await userEvent.click(screen.getByLabelText(/CrossFit/))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    // Paso 3: semana (asigna CrossFit al primer día, lunes).
    const sportChips = screen.getAllByRole('button', { name: /CrossFit/ })
    await userEvent.click(sportChips[0]!)

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    // Paso 4: objetivos.
    await userEvent.click(screen.getByLabelText('Dorsiflexión de tobillo'))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    // Pasos 5-8: equipo, zonas, preferencias y evaluación (válidos por defecto).
    for (let index = 0; index < 4; index += 1) {
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    }

    // Paso 9: plan.
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar' }))

    // Vuelve a Hoy y muestra el check-in (ya hay perfil).
    expect(
      await screen.findByRole('button', { name: '¿Cómo te encuentras hoy?' }),
    ).toBeInTheDocument()

    const profile = await repositories.profile.get()
    expect(profile?.sports).toContain('crossfit')
    expect(profile?.trainingDays).toContain('mon')
    expect(profile?.goals).toContain('ankle-dorsiflexion')

    const settings = await repositories.settings.get()
    expect(settings?.locale).toBe('es')
  })

  it('prefills the wizard when a profile already exists (editable)', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const existing = {
      ...setSportEnabled(createDraft('es'), 'crossfit', true),
      purposeAccepted: true,
    }
    await repositories.profile.save(
      buildProfile(existing, 'existing', '2026-10-01T00:00:00.000Z'),
    )

    renderOnboarding(repositories)

    // El paso de límites ya está aceptado: se puede continuar.
    const next = await screen.findByRole('button', { name: 'Siguiente' })
    await waitFor(() => {
      expect(next).toBeEnabled()
    })
    await userEvent.click(next)

    const crossfit = await screen.findByRole('checkbox', { name: /CrossFit/ })
    expect(crossfit).toBeChecked()
  })
})
