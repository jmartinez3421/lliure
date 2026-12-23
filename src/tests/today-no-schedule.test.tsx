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
import { emptyWeekSchedule } from '@/domain/profile/schedule'
import type { UserProfile, WeeklyGoal, Weekday } from '@/domain/profile/types'
import { buildSettings, createDraft } from '@/features/onboarding/model'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

const profile: UserProfile = {
  id: 'u1',
  sports: [],
  weeklySessions: {},
  trainingDays: [],
  doubleDays: [],
  weeklySchedule: emptyWeekSchedule(),
  goals: ['ankle-dorsiflexion'],
  equipment: ['none'],
  sensitiveRegions: [],
  preferredSessionMinutes: 10,
  locale: 'es',
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderWith(
  value: UserProfile,
  path = '/',
  weeklyGoal?: WeeklyGoal,
) {
  await i18n.changeLanguage('es')
  const db = new LliureDatabase(
    `lliure-no-schedule-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.profile.save(value)
  if (weeklyGoal) {
    const settings = buildSettings(createDraft('es'))
    await repositories.settings.save({ ...settings, weeklyGoal })
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('senda sin agenda', () => {
  it('trabaja el objetivo elegido y no habla de descanso', async () => {
    await renderWith(profile)
    await userEvent.click(
      await screen.findByRole('button', { name: /Ver los \d+ ejercicios/ }),
    )
    // Qué ejercicio concreto toca depende del día y la hora: importa el objetivo.
    const shown = exercises.filter(
      (item) =>
        !item.duplicateOf && screen.queryAllByText(item.name.es).length > 0,
    )
    expect(
      shown.some((item) =>
        item.goals.some((goal) => profile.goals.includes(goal)),
      ),
    ).toBe(true)
    expect(screen.queryByText('Día de descanso')).not.toBeInTheDocument()
  })

  it('usa tres sesiones como objetivo semanal', async () => {
    await renderWith(profile)
    // Alguna misión del día también puede marcar «0/3»: se mira la semana.
    const week = await screen.findByRole('heading', {
      name: 'Tu semana en la senda',
    })
    expect(
      within(week.closest('section')!).getByText('0/3'),
    ).toBeInTheDocument()
  })

  it('progreso no muestra un objetivo de cero sesiones', async () => {
    await renderWith(profile, '/progress')
    await screen.findByRole('heading', { level: 1, name: 'Progreso' })
    expect(screen.queryByText('0/0')).not.toBeInTheDocument()
  })

  it('progreso usa el mismo objetivo semanal que has elegido', async () => {
    await renderWith(profile, '/progress', { kind: 'sessions', target: 5 })
    expect(
      await screen.findByRole('img', { name: /Esta semana: 0 \/ 5/ }),
    ).toBeInTheDocument()
  })

  it('con agenda, un día libre sigue siendo descanso', async () => {
    const days: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
    const other = days[(new Date().getDay() + 3) % 7]!
    await renderWith({
      ...profile,
      sports: ['crossfit'],
      trainingDays: [other],
      weeklySchedule: { ...emptyWeekSchedule(), [other]: ['crossfit'] },
    })
    expect(await screen.findByText('Día de descanso')).toBeInTheDocument()
  })
})
