import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { exerciseClips } from '@/content/animations'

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

describe('revisión del 3D', () => {
  const open3d = () =>
    render(
      <RouterProvider
        router={createMemoryRouter(routes, {
          initialEntries: ['/dev/floki-3d'],
        })}
      />,
    )

  it('enseña los ejercicios con parte 3D junto a su dibujo', async () => {
    open3d()
    const picker = await screen.findByRole('combobox', { name: 'Ejercicio' })
    const done = exerciseClips.filter((clip) => clip.depth)
    expect(within(picker).getAllByRole('option')).toHaveLength(done.length)
    expect(document.querySelector('[data-bone="head"]')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Medir/ })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: /Punto/ })).toBeInTheDocument()
  })

  it('dice cuántos faltan y cuáles', async () => {
    open3d()
    const missing = exerciseClips.filter((clip) => !clip.depth)
    const summary = await screen.findByText(
      `Sin parte 3D: ${missing.length} de ${exerciseClips.length}`,
    )
    expect(summary).toBeInTheDocument()
    expect(screen.getByText(missing[0]!.id)).toBeInTheDocument()
  })
})
