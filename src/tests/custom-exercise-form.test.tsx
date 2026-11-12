import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { buildCustomExercise } from '@/domain/exercise/custom'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-form-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderEditor(path: string) {
  await i18n.changeLanguage('es')
  const repositories = makeRepositories()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders repositories={repositories}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { repositories, router }
}

function seededExercise() {
  return buildCustomExercise(
    {
      name: { es: 'Nombre original' },
      summary: { es: 'Resumen original' },
      instructions: { es: ['Paso original'] },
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
      id: 'custom-edit',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  )
}

describe('custom exercise form', () => {
  it('creates a custom exercise with Spanish only', async () => {
    const { repositories } = await renderEditor('/exercises/new')

    await userEvent.type(
      await screen.findByLabelText('Nombre ES'),
      'Mi movilidad',
    )
    await userEvent.type(screen.getByLabelText('Resumen ES'), 'Movilidad suave')
    await userEvent.type(screen.getByLabelText('Instrucciones ES'), 'Paso uno')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Rodilla' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Estático' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar ejercicio' }),
    )

    await waitFor(async () => {
      expect(await repositories.exercises.listCustom()).toHaveLength(1)
    })
    const [saved] = await repositories.exercises.listCustom()
    expect(saved?.id).toMatch(/^custom-/)
    expect(saved?.name).toEqual({ es: 'Mi movilidad' })
    expect(saved?.instructions.es).toEqual(['Paso uno'])
    expect(saved?.stopSignals.es.length).toBeGreaterThan(0)
    expect(saved?.regions).toEqual(['knee'])
    expect(saved?.methods).toEqual(['static'])
    expect(saved?.slug).toBe(saved?.id)
  })

  it('edits an existing custom exercise preserving its id and createdAt', async () => {
    await i18n.changeLanguage('es')
    const repositories = makeRepositories()
    await repositories.exercises.saveCustom(seededExercise())
    const router = createMemoryRouter(routes, {
      initialEntries: ['/exercises/custom-edit/edit'],
    })
    render(
      <AppProviders repositories={repositories}>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    const name = await screen.findByLabelText('Nombre ES')
    expect(name).toHaveValue('Nombre original')
    await userEvent.clear(name)
    await userEvent.type(name, 'Nombre editado')
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar ejercicio' }),
    )

    await waitFor(async () => {
      const [saved] = await repositories.exercises.listCustom()
      expect(saved?.name.es).toBe('Nombre editado')
    })
    const [saved] = await repositories.exercises.listCustom()
    expect(saved?.id).toBe('custom-edit')
    expect(saved?.createdAt).toBe('2026-01-01T00:00:00.000Z')
  })

  it('drops a Catalan translation that was filled and then cleared', async () => {
    const { repositories } = await renderEditor('/exercises/new')

    await userEvent.type(await screen.findByLabelText('Nombre ES'), 'Nombre')
    await userEvent.type(screen.getByLabelText('Resumen ES'), 'Resumen')
    await userEvent.type(screen.getByLabelText('Instrucciones ES'), 'Paso')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Rodilla' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Estático' }))

    await userEvent.click(screen.getByRole('tab', { name: /Català/ }))
    const caName = screen.getByLabelText('Nombre CA')
    await userEvent.type(caName, 'Nom')
    await userEvent.clear(caName)
    const caSummary = screen.getByLabelText('Resumen CA')
    await userEvent.type(caSummary, 'Resum')
    await userEvent.clear(caSummary)
    const caInstructions = screen.getByLabelText('Instrucciones CA')
    await userEvent.type(caInstructions, 'Pas')
    await userEvent.clear(caInstructions)

    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar ejercicio' }),
    )

    await waitFor(async () => {
      expect(await repositories.exercises.listCustom()).toHaveLength(1)
    })
    const [saved] = await repositories.exercises.listCustom()
    expect(saved?.name.ca).toBeUndefined()
    expect(saved?.summary.ca).toBeUndefined()
    expect(saved?.instructions.ca).toBeUndefined()
  })

  it('blocks saving when required Spanish content is missing', async () => {
    const { repositories, router } = await renderEditor('/exercises/new')

    await userEvent.type(
      await screen.findByLabelText('Nombre ES'),
      'Solo nombre',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar ejercicio' }),
    )

    expect((await screen.findAllByText('Obligatorio.')).length).toBeGreaterThan(
      0,
    )
    expect(await repositories.exercises.listCustom()).toEqual([])
    expect(router.state.location.pathname).toBe('/exercises/new')
  })
})
