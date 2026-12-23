import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { buildProfile, createQuickDraft } from '@/features/onboarding/model'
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
  return router
}

const next = () => screen.getByRole('button', { name: 'Siguiente' })

describe('onboarding flow', () => {
  it('creates a trainable profile in three steps without sports', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const router = renderOnboarding(repositories)

    const accept = await screen.findByLabelText(
      /Entiendo que la app es educativa/,
    )
    expect(next()).toBeDisabled()
    await userEvent.click(accept)
    await userEvent.click(screen.getByLabelText('Dorsiflexión de tobillo'))
    await userEvent.click(next())

    await userEvent.click(screen.getByLabelText('5 min'))
    await userEvent.click(next())

    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))

    expect(
      await screen.findByRole('button', { name: 'Iniciar rutina' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')

    const profile = await repositories.profile.get()
    expect(profile).toMatchObject({
      goals: ['ankle-dorsiflexion'],
      preferredSessionMinutes: 5,
      sports: [],
    })
    expect(profile?.onboardingCompletedAt).toBeTruthy()
    expect(await repositories.settings.get()).toMatchObject({
      locale: 'es',
      weeklyGoal: { kind: 'sessions', target: 3 },
    })
  })

  it('saves the sports picked as chips', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    renderOnboarding(repositories)
    await userEvent.click(
      await screen.findByLabelText(/Entiendo que la app es educativa/),
    )
    await userEvent.click(next())
    await userEvent.click(next())
    const chip = screen.getByRole('button', { name: /CrossFit/ })
    await userEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))
    await waitFor(async () => {
      expect((await repositories.profile.get())?.sports).toEqual(['crossfit'])
    })
  })

  it('sends an existing profile to the editor', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    await repositories.profile.save(
      buildProfile(createQuickDraft('es'), 'existing', '2026-10-01T00:00:00Z'),
    )
    const router = renderOnboarding(repositories)
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/settings/profile')
    })
  })
})
