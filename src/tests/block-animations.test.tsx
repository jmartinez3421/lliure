import 'fake-indexeddb/auto'
import { render, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { exercises, routines } from '@/content'
import { blockClips, exerciseClips } from '@/content/animations'
import { validateBlockAnimations } from '@/content/animations/validate'
import { LABELS } from '@/content/routines/labels'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []
afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

describe('bloques genéricos', () => {
  const clips = [...exerciseClips, ...blockClips]

  it('todos tienen una animación que existe', () => {
    expect(
      validateBlockAnimations(routines, exerciseClips, blockClips),
    ).toEqual([])
  })

  it('avisa si un bloque se queda sin animación o apunta a otra', () => {
    const routine = routines.find(({ items }) =>
      items.some((item) => item.kind === 'label'),
    )!
    const broken = (demo?: string) => ({
      ...routine,
      items: routine.items.map((item) =>
        item.kind === 'label' ? { ...item, demo } : item,
      ),
    })
    for (const demo of [undefined, 'no-existe']) {
      expect(
        validateBlockAnimations([broken(demo)], exerciseClips, blockClips)[0],
      ).toMatchObject({ level: 'error', code: 'missing-block-animation' })
    }
  })

  it('sus clips no pisan a los de los ejercicios', () => {
    expect(new Set(clips.map(({ id }) => id)).size).toBe(clips.length)
  })

  it('Floki también los hace en el reproductor', async () => {
    const db = new LliureDatabase('lliure-block-demo')
    databases.push(db)
    const prescription = {
      mode: 'duration',
      sets: 1,
      value: 90,
      unit: 'seconds',
      perSide: false,
    } as const
    const plan = {
      sessionId: 's1',
      items: [
        { ...LABELS.warmUp, kind: 'label', prescription },
        { kind: 'exercise', exerciseId: exercises[0]!.id, prescription },
      ],
    }
    render(
      <AppProviders repositories={createRepositories(db)}>
        <RouterProvider
          router={createMemoryRouter(routes, {
            initialEntries: [{ pathname: '/player', state: { plan } }],
          })}
        />
      </AppProviders>,
    )
    await waitFor(() =>
      expect(
        document.querySelector('[data-bone="thighR"]'),
      ).toBeInTheDocument(),
    )
  })
})
