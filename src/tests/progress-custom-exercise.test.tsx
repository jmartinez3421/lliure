import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { buildCustomExercise } from '@/domain/exercise/custom'
import type { SessionLog } from '@/domain/session/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-progress-custom-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function customExercise() {
  return buildCustomExercise(
    {
      name: { es: 'Puente propio' },
      summary: { es: 'Resumen propio' },
      instructions: { es: ['Paso propio'] },
      cues: { es: [] },
      commonMistakes: { es: [] },
      stopSignals: { es: ['Detente si duele.'] },
      regions: ['knee'],
      methods: ['static'],
      equipment: ['none'],
      goals: [],
      defaultPrescription: {
        mode: 'duration',
        sets: 2,
        value: 30,
        unit: 'seconds',
        perSide: false,
        restSeconds: 15,
      },
      unilateral: false,
    },
    {
      id: 'custom-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  )
}

function sessionWith(exerciseId: string): SessionLog {
  const prescription = customExercise().defaultPrescription
  return {
    id: `session-${exerciseId}`,
    startedAt: '2026-01-02T10:00:00.000Z',
    completedAt: '2026-01-02T10:10:00.000Z',
    plannedItems: [{ exerciseId, prescription }],
    completedItems: [
      {
        exerciseId,
        prescription,
        completedSets: 2,
        skipped: false,
      },
    ],
  }
}

async function renderProgress(
  repositories: ReturnType<typeof makeRepositories>,
) {
  await i18n.changeLanguage('es')
  const router = createMemoryRouter(routes, { initialEntries: ['/progress'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('progress with custom exercises', () => {
  it('counts custom exercises by region and shows their progression', async () => {
    const repositories = makeRepositories()
    const custom = customExercise()
    await repositories.exercises.saveCustom(custom)
    await repositories.sessions.save(sessionWith(custom.id))

    await renderProgress(repositories)

    expect(await screen.findByText('Puente propio')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Región' }))
    expect(await screen.findByText('Rodilla')).toBeInTheDocument()
  })

  it('ignores an unknown exercise id without crashing', async () => {
    const repositories = makeRepositories()
    await repositories.sessions.save(sessionWith('ghost-exercise'))

    await renderProgress(repositories)

    expect(
      await screen.findByText(
        'Completa alguna sesión para ver una sugerencia.',
      ),
    ).toBeInTheDocument()
  })
})
