import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { exercises, exercisesById } from '@/content'
import { exerciseClips } from '@/content/animations'
import { clipForExercise } from '@/content/animations/select'
import { validateAnimations } from '@/content/animations/validate'
import { BODY_REGIONS } from '@/domain/shared/taxonomy'
import type { PlayerPlan } from '@/domain/session/player'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []
beforeEach(async () => {
  await i18n.changeLanguage('es')
})
afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

describe('catálogo de animaciones', () => {
  it('cada ejercicio tiene la suya y todas son válidas', () => {
    expect(validateAnimations(exercises, exerciseClips)).toEqual([])
    expect(exerciseClips).toHaveLength(exercises.length)
  })

  it('avisa si falta, sobra, se repite o se estropea una', () => {
    const [first, second] = exerciseClips
    const codes = validateAnimations(exercises, [
      ...exerciseClips.slice(2),
      second!,
      second!,
      { ...first!, id: 'no-existe' },
      { ...exerciseClips[2]!, keyframes: [] },
    ]).map((issue) => `${issue.code}:${issue.ref}`)
    expect(codes).toEqual(
      expect.arrayContaining([
        `missing-animation:exercise:${first!.id}`,
        `duplicate-animation:exercise:${second!.id}`,
        'orphan-animation:exercise:no-existe',
        `invalid-animation:exercise:${exerciseClips[2]!.id}`,
      ]),
    )
  })
})

describe('ejercicios propios', () => {
  const base = exercises[0]!
  const custom = (change: Partial<typeof base>) =>
    clipForExercise({ ...base, id: 'propio', ...change }, exerciseClips)

  it('usan un movimiento orientativo de su región, y se marca como tal', () => {
    expect(clipForExercise(base, exerciseClips)).toMatchObject({
      clip: { id: base.id },
      generic: false,
    })
    for (const region of BODY_REGIONS) {
      for (const method of ['static', 'dynamic'] as const) {
        const { clip, generic } = custom({
          regions: [region],
          methods: [method],
        })
        expect(generic).toBe(true)
        expect(exercisesById.get(clip.id)?.regions).toContain(region)
      }
    }
  })

  it('distinguen estirar, mover y respirar', () => {
    const neck = (method: 'static' | 'dynamic') =>
      custom({ regions: ['neck'], methods: [method] }).clip.id
    expect(neck('static')).not.toBe(neck('dynamic'))
    expect(
      custom({ regions: ['full-body'], methods: ['breathing'] }).clip.id,
    ).toBe('breathing-360')
  })
})

function planFor(exerciseId: string): PlayerPlan {
  return {
    sessionId: 's1',
    restSeconds: 5,
    items: [
      {
        kind: 'exercise',
        exerciseId,
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
    ],
  }
}

function open(path: string, plan?: PlayerPlan) {
  const db = new LliureDatabase(
    `lliure-demo-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  render(
    <AppProviders repositories={createRepositories(db)}>
      <RouterProvider
        router={createMemoryRouter(routes, {
          initialEntries: [{ pathname: path, state: plan ? { plan } : null }],
        })}
      />
    </AppProviders>,
  )
}
const figure = () => document.querySelector('[data-bone="thighR"]')

describe('Floki en la app', () => {
  it('hace el ejercicio en el reproductor, da una pista y cambia de lado', async () => {
    const exercise = exercisesById.get('hip-cars')!
    open('/player', planFor(exercise.id))
    await waitFor(() => expect(figure()).toBeInTheDocument())
    expect(screen.getByText(exercise.cues.es[0]!)).toBeInTheDocument()
    expect(document.querySelector('[data-mirror]')).not.toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))
    for (const step of exercise.instructions.es) {
      expect(screen.getByText(step)).toBeInTheDocument()
    }

    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sin motivo' }))
    await waitFor(() =>
      expect(document.querySelector('[data-mirror]')).toBeNull(),
    )
  })

  it('también en la ficha del ejercicio', async () => {
    open('/exercises/cat-camel')
    await waitFor(() => expect(figure()).toBeInTheDocument())
    expect(screen.queryByText(/orientativo/i)).not.toBeInTheDocument()
  })
})
