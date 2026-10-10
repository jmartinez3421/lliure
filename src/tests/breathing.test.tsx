import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { BreathingPlan } from '@/domain/breathing/types'
import type { BreathingSessionLog } from '@/domain/breathing/types'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'
import { phaseTone } from '@/features/breathing/phaseTone'
import { beep } from '@/infrastructure/media/beep'
import { vibrate } from '@/infrastructure/haptics'

vi.mock('@/infrastructure/haptics', () => ({ vibrate: vi.fn() }))
vi.mock('@/infrastructure/media/beep', () => ({ beep: vi.fn() }))

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-breathe-ui-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderBreathe() {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  const router = createMemoryRouter(routes, { initialEntries: ['/breathe'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  await screen.findByRole('heading', { name: 'Respiración guiada' })
  return repositories
}

function oldSession(daysAgo: number, minutes: number): BreathingSessionLog {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(10, 0, 0, 0)
  return {
    id: `s-${daysAgo}`,
    mode: 'box',
    custom: false,
    presetId: 'box',
    presetNameKey: 'breathing.presets.box.name',
    startedAt: date.toISOString(),
    completedAt: date.toISOString(),
    minutes,
    cyclesCompleted: 1,
    cyclesPlanned: 1,
    completed: true,
  }
}

describe('breathing phase colours', () => {
  it('assigns a distinct tone to each action', () => {
    expect(phaseTone('inhale')).not.toBe(phaseTone('exhale'))
    expect(phaseTone('inhale')).not.toBe(phaseTone('hold-in'))
    expect(phaseTone('exhale')).not.toBe(phaseTone('hold-in'))
    // Ambas retenciones comparten el tono de "mantener".
    expect(phaseTone('hold-in')).toBe(phaseTone('hold-out'))
    expect(phaseTone(undefined)).toBe('var(--breath-inhale)')
  })
})

describe('breathing page', () => {
  it('shows the fixed presets with their pattern', async () => {
    await renderBreathe()
    expect(
      screen.getAllByRole('button', { name: /Box breathing/ }).length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByText('4-4-4-4').length).toBeGreaterThan(0)
    expect(
      screen.getByRole('button', { name: /Empezar respiración/ }),
    ).toBeInTheDocument()
  })

  it('saves a custom preset from the form', async () => {
    const repositories = await renderBreathe()
    await userEvent.click(
      screen.getByRole('button', { name: /Respiración personalizada/ }),
    )

    await userEvent.type(
      await screen.findByLabelText('Nombre del preset'),
      'Calma nocturna',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar preset' }),
    )

    await waitFor(async () => {
      expect(await repositories.breathing.listPresets()).toHaveLength(1)
    })
    const saved = await repositories.breathing.listPresets()
    expect(saved[0]?.name).toBe('Calma nocturna')
    expect(await screen.findByText('Calma nocturna')).toBeInTheDocument()
  })

  it('lets the user adjust cycles before starting', async () => {
    await renderBreathe()
    // Box breathing arranca con 8 ciclos por defecto.
    expect(screen.getByText('8')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Más' }))
    expect(screen.getByText('9')).toBeInTheDocument()
  })

  it('plays feedback between phases even without saved settings', async () => {
    const plan: BreathingPlan = {
      sessionId: 'b1',
      mode: 'box',
      custom: false,
      presetId: 'box',
      presetNameKey: 'breathing.presets.box.name',
      pattern: {
        inhaleSeconds: 4,
        holdInSeconds: 4,
        exhaleSeconds: 4,
        holdOutSeconds: 4,
      },
      cycles: 1,
    }
    const router = createMemoryRouter(routes, {
      initialEntries: [{ pathname: '/breathe/session', state: { plan } }],
    })
    render(
      <AppProviders repositories={makeRepositories()}>
        <RouterProvider router={router} />
      </AppProviders>,
    )
    await waitFor(() => {
      expect(beep).toHaveBeenCalled()
    })
    expect(vibrate).toHaveBeenCalled()
  })

  it('sums breathed minutes for the current window', async () => {
    const repositories = makeRepositories()
    await i18n.changeLanguage('es')
    await repositories.breathing.saveSession(oldSession(1, 7))
    const router = createMemoryRouter(routes, { initialEntries: ['/breathe'] })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    expect(await screen.findByText('7 min en total')).toBeInTheDocument()
  })

  it('navigates to previous time periods when older data exists', async () => {
    const repositories = makeRepositories()
    await i18n.changeLanguage('es')
    await repositories.breathing.saveSession(oldSession(40, 4))
    const router = createMemoryRouter(routes, { initialEntries: ['/breathe'] })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    const evolution = await screen.findByText('Evolución')
    const section = evolution.closest('div')?.parentElement
    expect(section).toBeTruthy()

    const previous = await screen.findByRole('button', {
      name: 'Periodo anterior',
    })
    expect(previous).toBeEnabled()
    const next = screen.getByRole('button', { name: 'Periodo siguiente' })
    expect(next).toBeDisabled()

    await userEvent.click(previous)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Periodo siguiente' }),
      ).toBeEnabled()
    })
  })

  it('shows an empty state when there is no data', async () => {
    await renderBreathe()
    expect(
      await screen.findByText(
        'Aún no hay sesiones de respiración en este periodo.',
      ),
    ).toBeInTheDocument()
  })

  it('switches ranges with accessible pressed state', async () => {
    await renderBreathe()
    const month = screen.getByRole('button', { name: '30 días' })
    expect(month).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(month)
    expect(month).toHaveAttribute('aria-pressed', 'true')
  })
})
