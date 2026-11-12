import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { buildCustomExercise } from '@/domain/exercise/custom'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []

function makeRepositories() {
  const db = new LliureDatabase(
    `lliure-catalog-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  return createRepositories(db)
}

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

function Probe() {
  const catalog = useExerciseCatalog()
  return (
    <div>
      <span>{catalog.byId.get('custom-1')?.name.es ?? 'missing'}</span>
      <span>{catalog.isCustom('custom-1') ? 'custom' : 'factory'}</span>
      <span>{String(catalog.exercises.length)}</span>
    </div>
  )
}

function customExercise() {
  return buildCustomExercise(
    {
      name: { es: 'Ejercicio propio' },
      summary: { es: 'Resumen' },
      instructions: { es: ['Paso'] },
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
    { id: 'custom-1', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
  )
}

describe('exercise catalog', () => {
  it('merges custom exercises with the factory catalog', async () => {
    const repositories = makeRepositories()
    await repositories.exercises.saveCustom(customExercise())

    render(
      <AppProviders repositories={repositories}>
        <Probe />
      </AppProviders>,
    )

    expect(await screen.findByText('Ejercicio propio')).toBeInTheDocument()
    expect(screen.getByText('custom')).toBeInTheDocument()
    expect(screen.getByText('119')).toBeInTheDocument()
  })

  it('falls back to the factory catalog without a provider', () => {
    render(<Probe />)
    expect(screen.getByText('missing')).toBeInTheDocument()
    expect(screen.getByText('factory')).toBeInTheDocument()
    expect(screen.getByText('118')).toBeInTheDocument()
  })
})
