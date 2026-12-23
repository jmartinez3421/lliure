import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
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

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

function url(router: ReturnType<typeof renderAt>) {
  return router.state.location.pathname + router.state.location.search
}

describe('explorar', () => {
  it.each([
    ['/routines', 'Rutinas', '/explore'],
    ['/programs', 'Programas', '/explore?tab=programs'],
    ['/exercises', 'Ejercicios', '/explore?tab=exercises'],
  ])('%s redirige a su pestaña', async (path, name, target) => {
    const router = renderAt(path)
    expect(await screen.findByRole('tab', { name })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(url(router)).toBe(target)
  })

  it('una pestaña desconocida equivale a rutinas', async () => {
    renderAt('/explore?tab=nada')
    expect(await screen.findByRole('tab', { name: 'Rutinas' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('cambiar de pestaña actualiza la URL y el contenido', async () => {
    const router = renderAt('/explore')
    await userEvent.click(
      await screen.findByRole('tab', { name: 'Ejercicios' }),
    )
    expect(url(router)).toBe('/explore?tab=exercises')
    expect(
      screen.getByRole('searchbox', { name: 'Buscar ejercicio' }),
    ).toBeInTheDocument()
  })

  it('«Crear» ofrece rutina y ejercicio', async () => {
    renderAt('/explore')
    await userEvent.click(await screen.findByRole('button', { name: 'Crear' }))
    expect(
      await screen.findByRole('link', { name: 'Nueva rutina' }),
    ).toHaveAttribute('href', '/routines/new')
    expect(
      screen.getByRole('link', { name: 'Nuevo ejercicio' }),
    ).toHaveAttribute('href', '/exercises/new')
  })
})

describe('otras rutas antiguas', () => {
  it.each([
    ['/today', '/', 'Senda'],
    ['/breathe', '/wellness', 'Calma'],
    ['/profile', '/settings', 'Guarida'],
  ])('%s redirige a %s', async (path, target, active) => {
    const router = renderAt(path)
    expect(await screen.findByRole('link', { name: active })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(url(router)).toBe(target)
  })
})

describe('guarida', () => {
  it('enlaza progreso, ajustes y datos', async () => {
    renderAt('/den')
    await screen.findByRole('heading', { level: 1, name: 'Guarida' })
    for (const [name, href] of [
      ['Progreso', '/progress'],
      ['Perfil y ajustes', '/settings'],
      ['Datos y privacidad', '/data'],
    ] as const) {
      expect(await screen.findByRole('link', { name })).toHaveAttribute(
        'href',
        href,
      )
    }
  })
})
