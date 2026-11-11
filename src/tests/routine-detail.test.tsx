import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'

describe('routine detail', () => {
  it('shows the routine summary, equipment and safety', async () => {
    await i18n.changeLanguage('es')
    const router = createMemoryRouter(routes, {
      initialEntries: ['/routines/morning-brief'],
    })
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    )

    expect(
      await screen.findByText(/Seis minutos para quitar la rigidez/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/Material/i)).toBeInTheDocument()
    expect(screen.getByText(/Seguridad/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/descansos de la rutina/i)).toBeInTheDocument()
  })
})
