import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { SessionLog } from '@/domain/session/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-progress-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

const session: SessionLog = {
  id: 's1',
  startedAt: new Date().toISOString(),
  completedAt: new Date().toISOString(),
  plannedItems: [],
  completedItems: [
    {
      exerciseId: 'knee-to-wall',
      prescription: {
        mode: 'reps',
        sets: 2,
        value: 10,
        unit: 'reps',
        perSide: false,
      },
      completedSets: 2,
      skipped: false,
    },
  ],
}

async function renderProgress() {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  await repositories.sessions.save(session)
  await repositories.checkIns.save({
    id: 'ci1',
    createdAt: new Date().toISOString(),
    pain: 4,
    fatigue: 2,
    stiffness: 2,
    painRegions: [],
    domsRegions: [],
    redFlags: [],
    availableMinutes: 20,
  })
  const router = createMemoryRouter(routes, { initialEntries: ['/progress'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return repositories
}

describe('progress', () => {
  it('renders the check-in chart with accessible day data', async () => {
    await renderProgress()
    expect(await screen.findByText('Tendencias')).toBeInTheDocument()
    // Cada día del gráfico expone sus valores (dolor 4/10 → nivel 3/5).
    expect(screen.getByLabelText(/Dolor 3\/5/)).toBeInTheDocument()
  })

  it('includes the breathing evolution section', async () => {
    await renderProgress()
    expect(await screen.findByText('Evolución')).toBeInTheDocument()
    expect(
      await screen.findByText(
        'Aún no hay sesiones de respiración en este periodo.',
      ),
    ).toBeInTheDocument()
  })

  it('records and deletes an assessment, recalculating', async () => {
    const repositories = await renderProgress()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Registrar' }),
    )
    const valueInput = screen.getByLabelText(/Valor/)
    await userEvent.clear(valueInput)
    await userEvent.type(valueInput, '10')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(async () => {
      expect(await repositories.assessments.list()).toHaveLength(1)
    })
    const saved = await repositories.assessments.list()
    expect(saved[0]?.value).toBe(10)
    expect((await screen.findAllByText(/10 cm/)).length).toBeGreaterThan(0)

    await userEvent.click(
      screen.getAllByRole('button', { name: 'Eliminar' })[0]!,
    )
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    )
    await waitFor(async () => {
      expect(await repositories.assessments.list()).toHaveLength(0)
    })
  })

  it('deletes a session, recalculating metrics', async () => {
    const repositories = await renderProgress()

    const deleteButtons = await screen.findAllByRole('button', {
      name: 'Eliminar',
    })
    await userEvent.click(deleteButtons[0]!)
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(async () => {
      expect(await repositories.sessions.list()).toHaveLength(0)
    })
  })
})
