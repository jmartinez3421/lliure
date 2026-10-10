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

async function renderToday(enrollment?: ProgramEnrollment) {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  await repositories.profile.save(profile)
  if (enrollment) await repositories.program.save(enrollment)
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

    // Los cambios respecto al cálculo anterior están disponibles bajo demanda.
    await userEvent.click(screen.getByRole('button', { name: 'Ver cambios' }))
    expect(
      await screen.findByText('Cambios desde el último cálculo'),
    ).toBeInTheDocument()
  })

  it('opens the exercise instructions from the routine summary', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )
    await screen.findByRole('button', { name: 'Iniciar rutina' })

    const exerciseButtons = await screen.findAllByRole('button', {
      name: /^Ver instrucciones de /,
    })
    expect(exerciseButtons.length).toBeGreaterThan(0)
    await userEvent.click(exerciseButtons[0])

    // Se abre el diálogo con las instrucciones del ejercicio.
    expect(await screen.findByText('Instrucciones')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument()
  })

  it('lets you recalculate the routine with a confirmation', async () => {
    await renderToday()
    await screen.findByText('Check-in rápido')
    await userEvent.click(
      screen.getByRole('button', { name: 'Obtener recomendación' }),
    )
    await screen.findByRole('button', { name: 'Iniciar rutina' })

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
