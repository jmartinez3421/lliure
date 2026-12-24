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
import type { FlokiProps } from '@/components/mascot3d/Floki'
import { exercises } from '@/content'
import { crystalBalance, type GamificationEvent } from '@/domain/gamification'
import { baselineCheckIn } from '@/domain/session/checkin'
import type { SessionLog } from '@/domain/session/types'
import { Celebration } from '@/features/gamification/Celebration'
import { buildProfile, createQuickDraft } from '@/features/onboarding/model'
import {
  createRepositories,
  type Repositories,
} from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

// Lo que lleva puesto se comprueba en lo que recibe Floki: en 3D no hay DOM.
vi.mock('@/components/mascot3d/Floki', () => ({
  Floki: ({ clip, outfit, turnable, trying }: FlokiProps) => (
    <div
      data-floki={clip.id}
      data-outfit={JSON.stringify(outfit ?? {})}
      data-turnable={turnable}
      data-trying={trying}
    />
  ),
}))
const floki = () => document.querySelector<HTMLElement>('[data-floki]')!

const databases: LliureDatabase[] = []
beforeEach(async () => {
  await i18n.changeLanguage('es')
})
afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function setup(
  data: { sessions?: SessionLog[]; events?: GamificationEvent[] } = {},
) {
  const db = new LliureDatabase(
    `lliure-loop-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.profile.save(
    buildProfile(createQuickDraft('es'), 'p1', new Date().toISOString()),
  )
  for (const item of data.sessions ?? []) await repositories.sessions.save(item)
  for (const item of data.events ?? [])
    await repositories.gamification.save(item)
  return repositories
}

function open(path: string, repositories: Repositories) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { router, ...view }
}

function session(minutes: number, id = 's1'): SessionLog {
  const now = new Date().toISOString()
  return {
    id,
    startedAt: now,
    completedAt: now,
    plannedItems: [],
    completedItems: [
      {
        exerciseId: exercises[0]!.id,
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 60,
          unit: 'seconds',
          perSide: false,
        },
        completedSets: 1,
        completedSeconds: minutes * 60,
        skipped: false,
        status: 'completed',
      },
    ],
    completionConfidence: 'exact',
  }
}
const crystals = (amount: number): GamificationEvent => ({
  id: 'quest:2026-01-01:move-5',
  kind: 'quest',
  at: '2026-01-01T12:00:00.000Z',
  crystals: amount,
})

describe('Senda', () => {
  it('recibe Floki, responde al toque y ofrece moverse o calmarse', async () => {
    const { router, container } = open('/', await setup())
    expect(
      await screen.findByText(/Soy Floki\. No doy discursos/),
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Saludar a Floki' }),
    )
    expect(screen.getByText(/las orejas no se tocan/)).toBeInTheDocument()

    // Perfil de 10 min: la rutina anuncia la XP que da completarla.
    expect(screen.getAllByText(/\+\d+ XP/).length).toBeGreaterThan(0)
    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])

    const calm = screen.getByRole('region', { name: /Tu calma de hoy/ })
    await userEvent.click(within(calm).getAllByRole('link')[0]!)
    expect(router.state.location.pathname).toMatch(/^\/wellness\/play\//)
    expect(router.state.location.search).toMatch(/^\?min=\d+$/)
  })

  it('tras moverte, lo reconoce y propone bajar revoluciones', async () => {
    open('/', await setup({ sessions: [session(5)] }))
    expect(await screen.findByText(/Eso ya está hecho/)).toBeInTheDocument()
    expect(
      screen.getByText('Para bajar revoluciones después de moverte.'),
    ).toBeInTheDocument()
  })

  it('con molestias, aunque sean leves, la sesión no va en color de empuje', async () => {
    const repositories = await setup()
    const card = async () =>
      (await screen.findByRole('button', { name: 'Iniciar rutina' })).closest(
        '.block-tone',
      )
    const first = open('/', repositories)
    expect(await card()).toHaveClass('tone-ember')
    first.unmount()

    await repositories.checkIns.save({
      ...baselineCheckIn({
        id: 'c1',
        createdAt: new Date().toISOString(),
        availableMinutes: 10,
      }),
      painRegions: ['knee'],
    })
    open('/', repositories)
    expect(await card()).toHaveClass('tone-glacier')
  })

  it('se adapta a tu energía en cuanto la marcas', async () => {
    open('/', await setup())
    await userEvent.click(
      await screen.findByRole('button', { name: 'Fundido' }),
    )
    expect(await screen.findByText(/modo ahorro/)).toBeInTheDocument()
  })
})

describe('celebración', () => {
  const show = (log: SessionLog, repositories: Repositories) =>
    render(
      <AppProviders repositories={repositories}>
        <Celebration practice={{ kind: 'movement', log }} />
      </AppProviders>,
    )

  it('cuenta XP, nivel, racha e insignias aunque aún no se haya guardado', async () => {
    const repositories = await setup()
    show(session(10), repositories)
    expect(await screen.findByText('¡Nivel 2!')).toBeInTheDocument()
    expect(screen.getByText('+110 XP')).toBeInTheDocument()
    expect(screen.getByText('Racha: 1 día')).toBeInTheDocument()
    expect(screen.getByText('Primer Aullido')).toBeInTheDocument()
  })

  it('lanza confeti, salvo si algo se dejó por molestias', async () => {
    const { container, unmount } = show(session(10), await setup())
    await screen.findByText('+110 XP')
    expect(container.querySelector('.confetti-piece')).not.toBeNull()
    unmount()

    const log = session(10, 's2')
    const hurt = {
      ...log.completedItems[0]!,
      completedSets: 0,
      completedSeconds: 0,
      skipped: true,
      status: 'skipped' as const,
      skippedReason: 'pain' as const,
    }
    const second = show(
      { ...log, completedItems: [...log.completedItems, hurt] },
      await setup(),
    )
    // Saltar por dolor no resta: la XP es la misma.
    await screen.findByText('+110 XP')
    expect(second.container.querySelector('.confetti-piece')).toBeNull()
  })

  it('no cuenta dos veces una sesión ya guardada', async () => {
    const log = session(5)
    show(log, await setup({ sessions: [log] }))
    expect(await screen.findByText('+60 XP')).toBeInTheDocument()
    expect(floki().dataset.floki).toBe('floki-celebrate-howl')
  })

  it('permite recoger las misiones sin salir', async () => {
    const repositories = await setup()
    const log = { ...session(10), usefulness: 5 }
    show(log, repositories)
    const [claim] = await screen.findAllByRole('button', { name: /^Recoger/ })
    await userEvent.click(claim!)
    expect(await screen.findByText('Recogido')).toBeInTheDocument()
    await waitFor(async () =>
      expect(
        crystalBalance(await repositories.gamification.list()),
      ).toBeGreaterThan(0),
    )
  })

  it('sin nada hecho no finge una victoria', async () => {
    show({ ...session(5), completedItems: [] }, await setup())
    expect(
      await screen.findByText(/No ha dado tiempo a sumar XP/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/\+\d+ XP/)).not.toBeInTheDocument()
  })

  it('cierra también una práctica de Calma', async () => {
    let clock = 1_000
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
    open('/wellness/play/coherence?min=3', await setup())
    await userEvent.click(
      await screen.findByRole('button', { name: 'Empezar' }),
    )
    await screen.findByText('Inhala')
    clock += 200_000
    await act(() => new Promise((resolve) => setTimeout(resolve, 260)))
    expect(await screen.findByText('+30 XP')).toBeInTheDocument()
    expect(screen.getByText('Primera Tregua')).toBeInTheDocument()
  })
})

describe('Guarida', () => {
  it('compra un accesorio, se lo pone a Floki y se puede quitar', async () => {
    const repositories = await setup({ events: [crystals(100)] })
    open('/den', repositories)
    await screen.findByRole('heading', { name: 'Armería' })
    const worn = () => floki().dataset.outfit!.includes('red-bandana')

    await userEvent.click(
      screen.getByRole('button', { name: 'Probar Bandana de Montaña' }),
    )
    // En la Guarida se le puede dar la vuelta para verlo.
    expect(floki().dataset.turnable).toBe('true')
    // Se prueba antes de pagar.
    expect(worn()).toBe(true)
    expect(floki().dataset.trying).toBe('red-bandana')
    expect(await repositories.gamification.list()).toHaveLength(1)

    await userEvent.click(
      screen.getByRole('button', { name: /^Conseguir por 60/ }),
    )
    expect(await screen.findByText('40 cristales')).toBeInTheDocument()
    await waitFor(async () =>
      expect(crystalBalance(await repositories.gamification.list())).toBe(40),
    )
    expect(worn()).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: /^Quitar/ }))
    await waitFor(() => expect(worn()).toBe(false))
  })

  it('sin cristales no vende y dice cuántos faltan', async () => {
    const repositories = await setup({ events: [crystals(10)] })
    open('/den', repositories)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Probar Cinta Ninja Rebelde' }),
    )
    expect(screen.getByText('Te faltan 50')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Conseguir/ })).toBeNull()
  })

  it('los escudos se recargan hasta dos', async () => {
    const repositories = await setup({ events: [crystals(200)] })
    open('/den', repositories)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Probar Escudo de Escarcha' }),
    )
    expect(screen.getByText(/Llevas 1 de 2/)).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: /^Conseguir por 40/ }),
    )
    expect(await screen.findByText(/Llevas 2 de 2/)).toBeInTheDocument()
    expect(screen.getByText('Ya llevas dos escudos.')).toBeInTheDocument()
    expect(crystalBalance(await repositories.gamification.list())).toBe(160)
  })

  it('enseña la vitrina con lo que falta', async () => {
    const { container } = open('/den', await setup({ sessions: [session(5)] }))
    await screen.findByRole('heading', { name: 'Insignias' })
    expect(screen.getByText('1 de 20')).toBeInTheDocument()
    expect(screen.getByText('Primer Aullido')).toBeInTheDocument()
    expect(screen.queryByText('Silencio en la Tundra')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Ver todas' }))
    expect(screen.getByText('Silencio en la Tundra')).toBeInTheDocument()
    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
