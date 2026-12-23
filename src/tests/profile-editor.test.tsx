import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { AppSettings, UserProfile } from '@/domain/profile/types'
import {
  buildProfile,
  createDraft,
  createQuickDraft,
  setSportEnabled,
} from '@/features/onboarding/model'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-profile-editor-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderEditor(profile?: UserProfile) {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  if (profile) await repositories.profile.save(profile)
  const router = createMemoryRouter(routes, {
    initialEntries: ['/settings/profile'],
  })
  return {
    repositories,
    router,
    show: () =>
      render(
        <AppProviders repositories={repositories}>
          <RouterProvider router={router} />
        </AppProviders>,
      ),
  }
}

const withSport = buildProfile(
  setSportEnabled(createDraft('es'), 'crossfit', true),
  'existing',
  '2026-10-01T00:00:00.000Z',
)

const next = () => screen.getByRole('button', { name: 'Siguiente' })

/** Avanza hasta el último paso y guarda. */
async function finish() {
  while (screen.queryByRole('button', { name: 'Siguiente' })) {
    await userEvent.click(next())
  }
  await userEvent.click(screen.getByRole('button', { name: 'Finalizar' }))
}

describe('profile editor', () => {
  it('prefills, edits the week and keeps identity and settings', async () => {
    const { repositories, router, show } = await renderEditor({
      ...withSport,
      goals: ['ankle-dorsiflexion'],
    })
    const settings: AppSettings = {
      theme: 'light',
      locale: 'es',
      haptics: false,
      sound: true,
      voice: false,
      analyticsConsent: true,
      weeklyGoal: { kind: 'sessions', target: 5 },
    }
    await repositories.settings.save(settings)
    show()

    expect(
      await screen.findByRole('checkbox', { name: /CrossFit/ }),
    ).toBeChecked()
    await userEvent.click(next())
    await userEvent.click(
      screen.getAllByRole('button', { name: /CrossFit/ })[0]!,
    )
    await finish()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/settings')
    })
    const saved = await repositories.profile.get()
    expect(saved).toMatchObject({
      id: 'existing',
      onboardingCompletedAt: '2026-10-01T00:00:00.000Z',
      trainingDays: ['mon'],
      goals: ['ankle-dorsiflexion'],
    })
    expect(await repositories.settings.get()).toMatchObject(settings)
  })

  it('can save a quick profile without sports or schedule', async () => {
    const { repositories, router, show } = await renderEditor(
      buildProfile(createQuickDraft('es'), 'quick', '2026-10-01T00:00:00.000Z'),
    )
    show()
    await screen.findByRole('checkbox', { name: /CrossFit/ })
    await finish()
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/settings')
    })
    expect((await repositories.profile.get())?.sports).toEqual([])
  })

  it('sends a user without profile to the onboarding', async () => {
    const { router, show } = await renderEditor()
    show()
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/onboarding')
    })
  })

  it('no ofrece opciones que no se guardan', async () => {
    const { show } = await renderEditor({
      ...withSport,
      goals: ['ankle-dorsiflexion'],
    })
    show()
    await screen.findByRole('checkbox', { name: /CrossFit/ })
    while (screen.queryByRole('button', { name: 'Siguiente' })) {
      expect(screen.queryByText(/recordatorio/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/evaluación/i)).not.toBeInTheDocument()
      await userEvent.click(next())
    }
  })
})
