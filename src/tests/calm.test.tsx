import 'fake-indexeddb/auto'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { PersistedWellness } from '@/domain/wellness/types'
import {
  createRepositories,
  type Repositories,
} from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []
let clock = 0

beforeEach(async () => {
  await i18n.changeLanguage('es')
  clock = 1_000
  // El tiempo real de una práctica son minutos: se adelanta el reloj a mano.
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
})
afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function repositoriesFor() {
  const db = new LliureDatabase(
    `lliure-calm-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

function open(path: string, repositories: Repositories = repositoriesFor()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { repositories, router, ...view }
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const begin = () => userEvent.click(button('Empezar'))
async function advance(ms: number) {
  clock += ms
  // Dos vueltas del reloj interno de la práctica.
  await act(() => new Promise((resolve) => setTimeout(resolve, 260)))
}

describe('pantalla Calma', () => {
  it('ofrece respirar, meditar y silencio, sin problemas de accesibilidad', async () => {
    const { container } = open('/wellness')
    await screen.findByRole('heading', { name: 'Calma', level: 1 })
    for (const name of [
      'Suspiro Fisiológico',
      'Descanso Profundo',
      'Temporizador Ártico',
      'Tu propio ritmo',
    ]) {
      expect(
        screen.getByRole('link', { name: new RegExp(name) }),
      ).toBeInTheDocument()
    }
    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })

  it('filtra por tiempo y lleva esa duración a la práctica', async () => {
    const { router } = open('/wellness')
    await screen.findByRole('heading', { name: 'Calma', level: 1 })
    await userEvent.click(button('2 min'))
    expect(
      screen.queryByRole('link', { name: /Descanso Profundo/ }),
    ).not.toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('link', { name: /Respiración Cuadrada/ }),
    )
    expect(router.state.location.pathname).toBe('/wellness/play/box')
    expect(await screen.findByRole('radio', { name: '2 min' })).toBeChecked()
  })

  it('las rutas antiguas siguen llegando aquí', async () => {
    for (const path of ['/breathe', '/breathe/session']) {
      const { router, unmount } = open(path)
      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/wellness'),
      )
      unmount()
    }
  })

  it('una práctica que no existe devuelve a la lista', async () => {
    const { router } = open('/wellness/play/no-existe')
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/wellness'),
    )
  })
})

describe('respirar', () => {
  it('guía las fases, termina sola y queda registrada', async () => {
    const { repositories } = open('/wellness/play/physiological-sigh?min=1')
    await screen.findByRole('heading', { name: 'Suspiro Fisiológico' })
    await begin()
    expect(await screen.findByText('Inhala')).toBeInTheDocument()
    await advance(2_600)
    expect(screen.getByText('Un sorbo más')).toBeInTheDocument()
    await advance(1_000)
    expect(screen.getByText('Exhala')).toBeInTheDocument()

    await advance(60_000)
    expect(
      await screen.findByRole('heading', { name: 'Hecho' }),
    ).toBeInTheDocument()
    await waitFor(async () => {
      expect(await repositories.wellness.listSessions()).toEqual([
        expect.objectContaining({
          kind: 'breathing',
          slug: 'physiological-sigh',
          minutes: 1,
          completed: true,
        }),
      ])
    })
    expect(await repositories.activeWellness.load()).toBeUndefined()
  })

  it('en pausa el tiempo no corre', async () => {
    open('/wellness/play/box?min=2')
    await screen.findByRole('heading', { name: 'Respiración Cuadrada' })
    await begin()
    await advance(1_000)
    await userEvent.click(button('Pausar'))
    await advance(60_000)
    expect(screen.getByText('Inhala')).toBeInTheDocument()
    await userEvent.click(button('Reanudar'))
    await advance(3_500)
    expect(screen.getByText('Mantén')).toBeInTheDocument()
  })

  it('admite un ritmo propio', async () => {
    const { repositories } = open('/wellness/play/custom')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Empezar personalizada' }),
    )
    expect(await screen.findByText('Inhala')).toBeInTheDocument()
    await waitFor(async () => {
      expect((await repositories.activeWellness.load())?.config).toMatchObject({
        slug: 'custom',
        custom: { pattern: { inhaleSeconds: 4, exhaleSeconds: 6 } },
      })
    })
  })
})

describe('meditar', () => {
  it('muestra cada indicación a su tiempo', async () => {
    open('/wellness/play/trench-reset?min=2')
    await screen.findByRole('heading', { name: 'Reset de Trinchera' })
    await begin()
    expect(await screen.findByText(/Para un momento/)).toBeInTheDocument()
    await advance(31_000)
    expect(screen.getByText(/Busca tres apoyos/)).toBeInTheDocument()
  })

  it('terminar antes guarda lo hecho', async () => {
    const { repositories } = open('/wellness/play/wolf-mind?min=5')
    await screen.findByRole('heading', { name: 'Mente de Lobo' })
    await begin()
    await advance(120_000)
    await userEvent.click(button('Terminar'))
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Sí, terminar',
      }),
    )
    await waitFor(async () => {
      expect(await repositories.wellness.listSessions()).toEqual([
        expect.objectContaining({ minutes: 2, completed: false }),
      ])
    })
  })
})

describe('temporizador', () => {
  it('acepta cualquier duración entre 1 y 45 minutos', async () => {
    const { repositories } = open('/wellness/play/arctic-timer')
    const field = await screen.findByRole('spinbutton', { name: /Minutos/ })
    await userEvent.clear(field)
    await userEvent.type(field, '7')
    await userEvent.click(screen.getByRole('radio', { name: 'Cada 2 min' }))
    await begin()
    await waitFor(async () => {
      expect((await repositories.activeWellness.load())?.config).toMatchObject({
        kind: 'timer',
        seconds: 420,
        intervalMinutes: 2,
      })
    })
  })
})

describe('práctica a medias', () => {
  const snapshot: PersistedWellness = {
    config: {
      sessionId: 'w1',
      kind: 'meditation',
      slug: 'wolf-mind',
      seconds: 300,
    },
    startedAt: '2026-11-01T20:00:00.000Z',
    elapsedMs: 50_000,
  }

  it('se retoma en pausa donde se dejó', async () => {
    const repositories = repositoriesFor()
    await repositories.activeWellness.save(snapshot)
    open('/wellness', repositories)
    await userEvent.click(
      await screen.findByRole('link', { name: 'Continuar' }),
    )
    expect(
      await screen.findByRole('button', { name: 'Reanudar' }),
    ).toBeInTheDocument()
    expect(screen.getByText('4:10')).toBeInTheDocument()
  })

  it('se puede descartar', async () => {
    const repositories = repositoriesFor()
    await repositories.activeWellness.save(snapshot)
    open('/wellness', repositories)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Descartar' }),
    )
    await waitFor(async () =>
      expect(await repositories.activeWellness.load()).toBeUndefined(),
    )
    expect(
      screen.queryByRole('link', { name: 'Continuar' }),
    ).not.toBeInTheDocument()
  })

  it('de un protocolo que ya no existe no bloquea la pantalla', async () => {
    const repositories = repositoriesFor()
    await repositories.activeWellness.save({
      ...snapshot,
      config: { ...snapshot.config, slug: 'retirado' },
    })
    open('/wellness', repositories)
    await screen.findByRole('heading', { name: 'Calma', level: 1 })
    expect(
      screen.queryByRole('link', { name: 'Continuar' }),
    ).not.toBeInTheDocument()
  })
})

it('el historial antiguo y el nuevo suman en la misma gráfica', async () => {
  const repositories = repositoriesFor()
  const now = new Date().toISOString()
  await repositories.breathing.saveSession({
    id: 'b1',
    mode: 'box',
    custom: false,
    startedAt: now,
    completedAt: now,
    minutes: 4,
    cyclesCompleted: 8,
    cyclesPlanned: 8,
    completed: true,
  })
  await repositories.wellness.saveSession({
    id: 'w1',
    kind: 'meditation',
    slug: 'body-scan',
    startedAt: now,
    completedAt: now,
    minutes: 5,
    completed: true,
  })
  open('/wellness', repositories)
  expect(await screen.findByText('9 min en total')).toBeInTheDocument()
})
