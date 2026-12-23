import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { buildProfile, createQuickDraft } from '@/features/onboarding/model'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-a11y-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderAt(path: string) {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const { container } = render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return container
}

const PATHS = [
  '/',
  '/wellness',
  '/wellness/play/box',
  '/wellness/play/arctic-timer',
  '/wellness/play/custom',
  '/explore',
  '/explore?tab=programs',
  '/explore?tab=exercises',
  '/exercises/new',
  '/den',
  '/progress',
  '/settings',
  '/onboarding',
]

describe('accessibility', () => {
  for (const path of PATHS) {
    it(`has no axe violations at ${path}`, async () => {
      const container = await renderAt(path)
      await screen.findByRole('heading', { level: 1 })
      const results = await axe(container, {
        rules: { 'color-contrast': { enabled: false } },
      })
      expect(results.violations).toEqual([])
    })
  }

  it('has no axe violations in the profile editor', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    await repositories.profile.save(
      buildProfile(createQuickDraft('es'), 'p1', '2026-10-01T00:00:00.000Z'),
    )
    const router = createMemoryRouter(routes, {
      initialEntries: ['/settings/profile'],
    })
    const { container } = render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )
    await screen.findByRole('heading', { level: 1, name: 'Editar perfil' })
    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })

  it('has no axe violations with the filter drawer open', async () => {
    const container = await renderAt('/exercises')
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(screen.getByRole('button', { name: /Filtros/ }))
    await screen.findByRole('dialog')

    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
