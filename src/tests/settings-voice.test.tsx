import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'

afterEach(() => vi.unstubAllGlobals())

it.each([
  ['se ofrece donde hay voz del sistema', {}, true],
  ['se oculta en el WebView de Android', undefined, false],
])('la voz %s', async (_name, synthesis, offered) => {
  vi.stubGlobal('speechSynthesis', synthesis)
  await i18n.changeLanguage('es')
  render(
    <AppProviders>
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: ['/settings'] })}
      />
    </AppProviders>,
  )
  await screen.findByRole('checkbox', { name: 'Vibración' })
  expect(screen.queryByRole('checkbox', { name: 'Voz' }) !== null).toBe(offered)
})
