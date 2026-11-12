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
import type { CustomRoutine } from '@/domain/profile/types'
import type { PlayerPlan } from '@/domain/session/player'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-player-custom-${Math.random().toString(36).slice(2)}`,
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

function routineWith(exerciseId: string): CustomRoutine {
  return {
    id: 'routine-1',
    name: { es: 'Mi rutina' },
    items: [
      {
        kind: 'exercise',
        exerciseId,
        prescription: customExercise().defaultPrescription,
      },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function renderPlayer(plan: PlayerPlan) {
  const repositories = makeRepositories()
  const router = createMemoryRouter(routes, {
    initialEntries: [{ pathname: '/player', state: { plan } }],
  })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { repositories, router }
}

describe('custom exercise in player', () => {
  it('shows the custom name and instructions', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const custom = customExercise()
    await repositories.exercises.saveCustom(custom)

    const plan: PlayerPlan = {
      sessionId: 'session-1',
      items: [
        {
          kind: 'exercise',
          exerciseId: custom.id,
          prescription: custom.defaultPrescription,
        },
      ],
    }
    const router = createMemoryRouter(routes, {
      initialEntries: [{ pathname: '/player', state: { plan } }],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    expect(await screen.findByText('Puente propio')).toBeInTheDocument()
    expect(screen.getByText(/Paso propio/)).toBeInTheDocument()
  })

  it('does not start a plan without exercise items', async () => {
    await i18n.changeLanguage('es')
    renderPlayer({
      sessionId: 'session-empty',
      items: [
        {
          kind: 'label',
          label: { es: 'Bloque sin ejercicio' },
        },
      ],
    })

    expect(await screen.findByText('No hay sesión activa.')).toBeInTheDocument()
  })

  it('resolves a custom exercise in the routine detail and its dialog', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    const custom = customExercise()
    await repositories.exercises.saveCustom(custom)
    await repositories.routines.saveCustom(routineWith(custom.id))

    const router = createMemoryRouter(routes, {
      initialEntries: ['/routines/routine-1'],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    expect(await screen.findByText('Puente propio')).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Ver instrucciones de Puente propio',
      }),
    )
    expect(await screen.findByText('Resumen propio')).toBeInTheDocument()
    expect(screen.getAllByText('Paso propio').length).toBeGreaterThan(0)
  })
})
