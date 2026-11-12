import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { ProgramEnrollment } from '@/domain/program/types'
import type { UserProfile } from '@/domain/profile/types'
import type { PersistedPlayer } from '@/domain/session/player'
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
    `lliure-today-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderToday(
  enrollment?: ProgramEnrollment,
  activeSession?: PersistedPlayer,
) {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  await repositories.profile.save(profile)
  if (enrollment) await repositories.program.save(enrollment)
  if (activeSession) await repositories.activeSession.save(activeSession)
  const router = createMemoryRouter(routes, { initialEntries: ['/today'] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return repositories
}

describe('today check-in', () => {
  it('shows a ready recommendation for a green check-in', async () => {
    await renderToday()
    expect(await screen.findByText('Check-in rápido')).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )

    // El estado "verde" ya no muestra la etiqueta "Listo para entrenar".
    expect(screen.queryByText('Listo para entrenar')).not.toBeInTheDocument()
    expect(
      (await screen.findAllByRole('button', { name: 'Iniciar rutina' })).length,
    ).toBeGreaterThan(0)
  })

  it('stops and shows the safety message with a red flag', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')

    await userEvent.click(screen.getByRole('button', { name: 'Dolor agudo' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )

    expect(
      await screen.findByText('Detente y busca valoración'),
    ).toBeInTheDocument()
  })

  it('keeps the check-in for the day and shows its summary', async () => {
    const repositories = await renderToday()
    await screen.findByText('Check-in rápido')

    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )

    expect(await screen.findByText('Check-in de hoy')).toBeInTheDocument()
    expect(await repositories.checkIns.list()).toHaveLength(1)
  })

  it('recalculates the routine after editing the check-in', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')

    // Bandera roja → la recomendación se detiene.
    await userEvent.click(screen.getByRole('button', { name: 'Dolor agudo' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )
    expect(
      await screen.findByText('Detente y busca valoración'),
    ).toBeInTheDocument()

    // Editar el check-in y quitar la bandera → vuelve a recomendar.
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Dolor agudo' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )
    expect(
      await screen.findByRole('button', { name: 'Iniciar rutina' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Detente y busca valoración'),
    ).not.toBeInTheDocument()

    // Los cambios respecto al cálculo anterior viven en la hoja «por qué».
    await userEvent.click(
      screen.getByRole('button', { name: '¿Por qué esta sesión?' }),
    )
    expect(
      await screen.findByText('Cambios desde el último cálculo'),
    ).toBeInTheDocument()
  })

  it('starts with a compact check-in and reveals details on demand', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')
    expect(screen.queryByText('Zonas con dolor')).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Más detalles (opcional)' }),
    )
    expect(await screen.findByText('Zonas con dolor')).toBeInTheDocument()
  })

  it('lets you adjust duration and focus without editing the full check-in', async () => {
    await renderToday()
    await screen.findByRole('button', { name: 'Iniciar rutina' })

    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    expect(
      await screen.findByText('Ajustar la recomendación'),
    ).toBeInTheDocument()

    const tenMinutes = screen.getByRole('button', { name: '10 min' })
    await userEvent.click(tenMinutes)
    expect(tenMinutes).toHaveAttribute('aria-pressed', 'true')

    const mobility = screen.getByRole('button', {
      name: 'Movilidad general',
    })
    await userEvent.click(mobility)
    expect(mobility).toHaveAttribute('aria-pressed', 'true')
  })

  it('opens the exercise instructions from the routine summary', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )
    await screen.findByRole('button', { name: 'Iniciar rutina' })
    await userEvent.click(
      screen.getByRole('button', { name: '¿Por qué esta sesión?' }),
    )

    const exerciseButtons = await screen.findAllByRole('button', {
      name: /^Ver instrucciones de /,
    })
    expect(exerciseButtons.length).toBeGreaterThan(0)
    await userEvent.click(exerciseButtons[0])

    // Se abre el diálogo con las instrucciones del ejercicio.
    expect(await screen.findByText('Instrucciones')).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: 'Cerrar' }).length,
    ).toBeGreaterThan(0)
  })

  it('lets you recalculate the routine with a confirmation', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )
    await screen.findByRole('button', { name: 'Iniciar rutina' })

    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Recalcular' }))
    expect(
      await screen.findByText('¿Recalcular la rutina con tus datos actuales?'),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Sí, recalcular' }),
    )
    expect(await screen.findByText('Check-in de hoy')).toBeInTheDocument()
  })
})

describe('today active session', () => {
  it('offers to resume a persisted session', async () => {
    await renderToday(undefined, {
      plan: {
        sessionId: 'active-1',
        items: [
          {
            kind: 'exercise',
            exerciseId: 'cat-camel',
            prescription: {
              mode: 'reps',
              sets: 1,
              value: 6,
              unit: 'reps',
              perSide: false,
            },
          },
        ],
      },
      status: 'paused',
      stepIndex: 0,
      remainingMs: 5_000,
      savedAtMs: 0,
    })

    expect(
      await screen.findByText('Tienes una sesión en curso'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Continuar sesión' }),
    ).toBeInTheDocument()
  })
})

describe('today program access', () => {
  it('surfaces the active program with a one-tap next routine', async () => {
    await renderToday({
      id: 'enroll-1',
      programId: 'program-ankle-squat',
      programVersion: 1,
      startedAt: '2026-01-01T00:00:00.000Z',
      days: [],
    })

    expect(await screen.findByText('Tobillo y sentadilla')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Hacer la sesión' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ver programa' }),
    ).toBeInTheDocument()
  })
})
