import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { exercises } from '@/content'
import type { SessionLog } from '@/domain/session/types'
import { buildProfile, createQuickDraft } from '@/features/onboarding/model'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

beforeEach(async () => {
  await i18n.changeLanguage('es')
})

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

/** Completa cualquier misión del día: 20 min, sin saltos, variada y valorada. */
function bigSession(): SessionLog {
  const now = new Date().toISOString()
  return {
    id: 's1',
    startedAt: now,
    completedAt: now,
    plannedItems: [],
    completedItems: exercises.slice(0, 5).map((exercise) => ({
      exerciseId: exercise.id,
      prescription: {
        mode: 'duration',
        sets: 1,
        value: 240,
        unit: 'seconds',
        perSide: false,
      },
      completedSets: 1,
      completedSeconds: 240,
      skipped: false,
      status: 'completed',
    })),
    usefulness: 4,
    completionConfidence: 'exact',
  }
}

async function show(path: string, sessions: SessionLog[] = []) {
  const db = new LliureDatabase(
    `lliure-today-game-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.profile.save(
    buildProfile(createQuickDraft('es'), 'p1', new Date().toISOString()),
  )
  for (const session of sessions) await repositories.sessions.save(session)
  const view = () =>
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider
          router={createMemoryRouter(routes, { initialEntries: [path] })}
        />
      </AppProviders>,
    )
  return { repositories, unmount: view().unmount, view }
}

describe('Senda gamificada', () => {
  it('un usuario nuevo ve su punto de partida y tres misiones', async () => {
    await show('/')
    const stats = await screen.findByRole('list', { name: 'Tu progreso' })
    expect(within(stats).getByText('Racha: 0 días')).toBeInTheDocument()
    expect(within(stats).getByText('Nivel 1')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Misiones de hoy' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Recoger/ })).toBeNull()
  })

  it('recoger una misión suma cristales y sobrevive a volver a entrar', async () => {
    const { repositories, unmount, view } = await show('/', [bigSession()])
    const [claim] = await screen.findAllByRole('button', { name: /^Recoger/ })
    await userEvent.click(claim!)

    expect(
      await screen.findByText(/^Cristales de Escarcha: [1-9]/),
    ).toBeInTheDocument()
    expect(screen.getByText('Recogido')).toBeInTheDocument()
    await waitFor(async () =>
      expect(await repositories.gamification.list()).toHaveLength(1),
    )

    unmount()
    view()
    expect(await screen.findByText('Recogido')).toBeInTheDocument()
  })
})

describe('Guarida', () => {
  it('muestra el rango y la XP que falta', async () => {
    await show('/den', [bigSession()])
    // 200 XP de movimiento + 10 por no saltar: nivel 2 con 110 de 150.
    expect(
      await screen.findByRole('progressbar', { name: 'Nivel 2' }),
    ).toHaveAttribute('aria-valuenow', '110')
    expect(screen.getByText('Cachorro Callejero')).toBeInTheDocument()
  })
})
