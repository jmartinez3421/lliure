import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import type { FlokiLine } from '@/domain/gamification'
import { FlokiStage } from '@/features/today/FlokiStage'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

// La versión publicada, mientras el 3D sea solo de desarrollo.
vi.mock('@/components/mascot3d/open-stage', () => ({ openStage: undefined }))

beforeEach(() => i18n.changeLanguage('es'))
const drawing = () => document.querySelector('svg:has([data-bone="head"])')!

describe('sin 3D, las pantallas quedan como estaban', () => {
  it('Senda', () => {
    render(
      <FlokiStage
        title="Hola"
        date="hoy"
        hour={10}
        line={{ key: 'floki.lines.morning' } as unknown as FlokiLine}
        outfit={{}}
      />,
    )
    expect(drawing().closest('button')!.parentElement).toHaveClass('-mt-3')
  })

  it('Calma', async () => {
    const db = new LliureDatabase('lliure-floki-2d')
    render(
      <AppProviders repositories={createRepositories(db)}>
        <RouterProvider
          router={createMemoryRouter(routes, { initialEntries: ['/wellness'] })}
        />
      </AppProviders>,
    )
    await screen.findByRole('heading', { name: 'Calma', level: 1 })
    expect(drawing()).toHaveClass('-mt-4', 'w-48')
    await db.delete()
  })
})
