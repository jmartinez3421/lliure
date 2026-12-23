import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { exercisesById } from '@/content'
import { exerciseClips } from '@/content/animations'
import { ARMORY } from '@/domain/gamification'
import { WOLF_EXPRESSIONS } from '@/domain/mascot/types'
import { REVIEW_BATCHES } from '@/features/dev/review-batches'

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
    expect(within(picker).getAllByRole('option')).toHaveLength(
      done.length + WOLF_CLIPS.length,
    )
    expect(document.querySelector('[data-bone="head"]')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Medir/ })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: /Punto/ })).toBeInTheDocument()
  })

  it('deja elegir cualquier expresión y accesorio', async () => {
    open3d()
    const faces = await screen.findByRole('combobox', { name: 'Expresión' })
    // La del propio movimiento y las siete.
    expect(within(faces).getAllByRole('option')).toHaveLength(
      WOLF_EXPRESSIONS.length + 1,
    )
    for (const { id, slot } of ARMORY) {
      if (!slot) continue
      const toggle = screen.getByRole('button', { name: id })
      await userEvent.click(toggle)
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
    }
    // La cinta y las gafas comparten sitio.
    expect(
      screen.getByRole('button', { name: 'rebel-headband' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('las tandas suman 115 ejercicios del catálogo, sin repetir', () => {
    const ids = REVIEW_BATCHES.flatMap((batch) => batch.ids)
    expect(ids).toHaveLength(115)
    expect(new Set(ids).size).toBe(115)
    for (const id of ids)
      expect(exerciseClips.some((clip) => clip.id === id)).toBe(true)
  })

  it('se da el visto bueno o se pide un cambio, y se recuerda', async () => {
    localStorage.clear()
    const view = open3d()
    await userEvent.click(await screen.findByRole('button', { name: 'Bien' }))
    // Pasa solo al siguiente.
    const picker = () =>
      screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ejercicio' })
    const second = picker().value
    const first = picker().options[0]!.value
    expect(second).not.toBe(first)

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Qué cambiarías' }),
      'La rodilla se va hacia dentro',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar' }))
    view.unmount()

    open3d()
    const summary = await screen.findByTestId('summary')
    expect(summary).toHaveTextContent('1 bien, 1 por cambiar')
    expect(summary).toHaveTextContent('La rodilla se va hacia dentro')
    expect(summary).toHaveTextContent(second)
  })

  it('al lado del 3D se leen instrucciones y errores', async () => {
    open3d()
    const picker = await screen.findByRole<HTMLSelectElement>('combobox', {
      name: 'Ejercicio',
    })
    const exercise = exercisesById.get(picker.value)!
    expect(screen.getByText(exercise.instructions.es[0]!)).toBeInTheDocument()
    expect(screen.getByText(exercise.commonMistakes.es[0]!)).toBeInTheDocument()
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
