import 'fake-indexeddb/auto'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'

const LABELS = ['Hoy', 'Rutinas', 'Ejercicios', 'Progreso', 'Perfil']

beforeEach(async () => {
  await i18n.changeLanguage('es')
})

async function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return screen.findByRole('navigation', { name: 'Navegación principal' })
}

describe('bottom navigation', () => {
  it('offers the five destinations with visible labels', async () => {
    const nav = await renderAt('/routines')
    const links = within(nav).getAllByRole('link')
    expect(links).toHaveLength(LABELS.length)
    for (const label of LABELS) {
      expect(within(nav).getByRole('link', { name: label })).toBeVisible()
    }
  })

  it('marks the current destination', async () => {
    const nav = await renderAt('/routines')
    expect(within(nav).getByRole('link', { name: 'Rutinas' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Hoy' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('has no separate orb action', async () => {
    const nav = await renderAt('/today')
    expect(within(nav).queryAllByRole('button')).toHaveLength(0)
  })
})
