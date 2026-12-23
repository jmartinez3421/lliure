import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

describe('app shell', () => {
  it('renders the bottom navigation and Today page in Spanish', async () => {
    await i18n.changeLanguage('es')
    renderAt('/today')

    expect(
      await screen.findByRole('heading', { name: 'Senda' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Senda' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Calma' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explorar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Guarida' })).toBeInTheDocument()
  })

  it('renders labels in English after switching language', async () => {
    await i18n.changeLanguage('en')
    renderAt('/routines')

    expect(
      await screen.findByRole('heading', { name: 'Explore' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Path' })).toBeInTheDocument()
  })

  it('keeps the bottom navigation above page content', async () => {
    await i18n.changeLanguage('es')
    renderAt('/exercises')

    // Las estrellas de favorito usan z-10 para quedar sobre el enlace de la
    // tarjeta; la barra inferior necesita una capa superior para no quedar
    // debajo de ellas al hacer scroll.
    expect(await screen.findByRole('navigation')).toHaveClass('z-40')
  })

  it('empieza cada pantalla por arriba', async () => {
    await i18n.changeLanguage('es')
    renderAt('/wellness')
    const scrollTo = vi.spyOn(window, 'scrollTo').mockReturnValue(undefined)
    await userEvent.click(await screen.findByRole('link', { name: 'Explorar' }))
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
    scrollTo.mockRestore()
  })
})
