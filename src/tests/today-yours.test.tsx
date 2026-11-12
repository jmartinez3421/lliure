import 'fake-indexeddb/auto'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { exercises } from '@/content'
import { buildCustomExercise } from '@/domain/exercise/custom'
import type { CustomRoutine, UserProfile } from '@/domain/profile/types'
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

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-yours-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function customRoutine(items: CustomRoutine['items']): CustomRoutine {
  return {
    id: 'routine-custom',
    name: { es: 'Mi rutina guardada' },
    items,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

async function renderToday(repositories: ReturnType<typeof makeRepositories>) {
  await i18n.changeLanguage('es')
  await repositories.profile.save(profile)
  const router = createMemoryRouter(routes, { initialEntries: ['/today'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

describe('today your routines', () => {
  it('shows favorited routines and opens their detail', async () => {
    const repositories = makeRepositories()
    const exercise = exercises[0]!
    await repositories.routines.saveCustom(
      customRoutine([
        {
          kind: 'exercise',
          exerciseId: exercise.id,
          prescription: exercise.defaultPrescription,
        },
      ]),
    )
    await repositories.favorites.add({
      id: 'f1',
      refType: 'routine',
      refId: 'morning-brief',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    await repositories.favorites.add({
      id: 'f2',
      refType: 'routine',
      refId: 'routine-custom',
      createdAt: '2026-01-02T00:00:00.000Z',
    })

    const router = await renderToday(repositories)

    expect(await screen.findByText('Tus rutinas')).toBeInTheDocument()
    expect(screen.getByText('Movilidad matinal breve')).toBeInTheDocument()
    expect(screen.getByText('Mi rutina guardada')).toBeInTheDocument()

    await userEvent.click(
      screen.getAllByRole('link', { name: 'Movilidad matinal breve' })[0]!,
    )
    expect(router.state.location.pathname).toBe('/routines/morning-brief')
  })

  it('hides the section without favorites', async () => {
    await renderToday(makeRepositories())
    expect(screen.queryByText('Tus rutinas')).not.toBeInTheDocument()
  })

  it('filters out routines without exercises', async () => {
    const repositories = makeRepositories()
    await repositories.routines.saveCustom(customRoutine([]))
    await repositories.favorites.add({
      id: 'f1',
      refType: 'routine',
      refId: 'routine-custom',
      createdAt: '2026-01-01T00:00:00.000Z',
    })

    await renderToday(repositories)
    expect(screen.queryByText('Tus rutinas')).not.toBeInTheDocument()
  })

  it('never recommends a custom exercise', async () => {
    const repositories = makeRepositories()
    const custom = buildCustomExercise(
      {
        name: { es: 'Ejercicio fantasma' },
        summary: { es: 'Resumen' },
        instructions: { es: ['Paso'] },
        cues: { es: [] },
        commonMistakes: { es: [] },
        stopSignals: { es: ['Detente si duele.'] },
        regions: ['knee'],
        methods: ['static'],
        equipment: ['none'],
        goals: ['general-mobility'],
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
        id: 'custom-ghost',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    )
    await repositories.exercises.saveCustom(custom)

    await renderToday(repositories)
    await userEvent.click(
      await screen.findByRole('button', { name: '¿Cómo te encuentras hoy?' }),
    )
    const sheet = await screen.findByRole('dialog')
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'Obtener recomendación' }),
    )

    expect(screen.queryByText('Ejercicio fantasma')).not.toBeInTheDocument()
  })
})
