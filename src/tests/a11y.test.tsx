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
  '/explore',
  '/explore?tab=programs',
  '/explore?tab=exercises',
  '/exercises/new',
  '/den',
  '/progress',
  '/settings',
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
