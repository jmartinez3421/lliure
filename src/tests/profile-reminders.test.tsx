import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-profile-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

describe('reminders UI', () => {
  it('adds a reminder and persists it without requiring permission', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const router = createMemoryRouter(routes, { initialEntries: ['/profile'] })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    await userEvent.click(
      await screen.findByRole('button', { name: 'Añadir recordatorio' }),
    )

    await waitFor(async () => {
      expect(await repositories.reminders.list()).toHaveLength(1)
    })
  })
})
