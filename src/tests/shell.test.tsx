import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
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
      await screen.findByRole('heading', { name: 'Hoy' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Rutinas/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ejercicios/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Progreso/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Perfil/ })).toBeInTheDocument()
  })

  it('renders labels in English after switching language', async () => {
    await i18n.changeLanguage('en')
    renderAt('/routines')

    expect(
      await screen.findByRole('heading', { name: 'Routines' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Today/ })).toBeInTheDocument()
  })

  it('keeps the bottom navigation above page content', async () => {
    await i18n.changeLanguage('es')
    renderAt('/exercises')

    // Las estrellas de favorito usan z-10 para quedar sobre el enlace de la
    // tarjeta; la barra inferior necesita una capa superior para no quedar
    // debajo de ellas al hacer scroll.
    expect(await screen.findByRole('navigation')).toHaveClass('z-40')
  })
})
