import 'fake-indexeddb/auto'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'

beforeEach(async () => {
  await i18n.changeLanguage('es')
})

function renderExercises() {
  const router = createMemoryRouter(routes, { initialEntries: ['/exercises'] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

function resultRows() {
  return document.querySelectorAll('a[href^="/exercises/"]')
}

describe('exercise library filters', () => {
  it('narrows the list while typing', async () => {
    renderExercises()
    await screen.findByRole('heading', { level: 1, name: 'Ejercicios' })
    const initial = resultRows().length
    await userEvent.type(screen.getByRole('searchbox'), 'cadera')
    expect(resultRows().length).toBeLessThan(initial)
  })

  it('applies a region from the drawer and keeps it when closing', async () => {
    renderExercises()
    await screen.findByRole('heading', { level: 1, name: 'Ejercicios' })

    await userEvent.click(screen.getByRole('button', { name: /Filtros/ }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadera y aductores' }),
    )
    expect(
      within(dialog).getByRole('button', { name: 'Cadera y aductores' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(within(dialog).getByRole('button', { name: /^Ver / }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/1 filtro/)).toBeInTheDocument()
  })

  it('pluralizes the active filter count', async () => {
    renderExercises()
    await screen.findByRole('heading', { level: 1, name: 'Ejercicios' })
    await userEvent.click(screen.getByRole('button', { name: /Filtros/ }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadera y aductores' }),
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Dinámico' }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: /^Ver / }))
    expect(screen.getByText(/2 filtros/)).toBeInTheDocument()
  })

  it('clears filters without touching the query', async () => {
    renderExercises()
    await screen.findByRole('heading', { level: 1, name: 'Ejercicios' })

    await userEvent.type(screen.getByRole('searchbox'), 'cadera')
    await userEvent.click(screen.getByRole('button', { name: /Filtros/ }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadera y aductores' }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: /^Ver / }))

    await userEvent.click(screen.getByRole('button', { name: /^Limpiar/ }))
    expect(screen.queryByText(/1 filtro/)).not.toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('cadera')
  })
})
