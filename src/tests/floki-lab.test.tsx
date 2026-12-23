import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'

const figure = () =>
  document.querySelector('[data-testid="stage"] [data-bone="thighR"]')!

it('el laboratorio cambia de clip, de vista y de ángulos', async () => {
  render(
    <AppProviders>
      <RouterProvider
        router={createMemoryRouter(routes, {
          initialEntries: ['/dev/floki-lab'],
        })}
      />
    </AppProviders>,
  )
  await screen.findByRole('heading', { name: 'Laboratorio de Floki' })
  await userEvent.click(
    screen.getByRole('button', { name: 'floki-rest-supine' }),
  )
  expect(figure()).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Pose libre' }))
  const before = figure().getAttribute('transform')
  const slider = screen.getByRole('slider', { name: 'hipR' })
  fireEvent.change(slider, { target: { value: '80' } })
  expect(figure().getAttribute('transform')).not.toBe(before)

  await userEvent.click(screen.getByRole('button', { name: 'sleepy' }))
  expect(
    document.querySelector('[data-testid="stage"] [data-expression="sleepy"]'),
  ).not.toBeNull()
})
