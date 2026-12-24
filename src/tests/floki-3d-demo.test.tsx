import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MotionConfig } from 'framer-motion'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import i18n from '@/app/i18n'
import { ExerciseDemo } from '@/components/mascot/ExerciseDemo'
import type { Seat, SeatState, Shot, Stage } from '@/components/mascot3d/stage'
import { exercisesById } from '@/content'
import { exerciseClips } from '@/content/animations'

const fake = vi.hoisted(() => ({
  level: 'full' as 'full' | 'off',
  load: undefined as undefined | (() => Promise<unknown>),
}))
vi.mock('@/components/mascot3d/quality', () => ({
  initialLevel: () => fake.level,
}))
vi.mock('@/components/mascot3d/stage', () => ({
  loadStage: () => fake.load!(),
}))

const ninety = exercisesById.get('hip-90-90-switch')!
const bridge = exercisesById.get('glute-bridge-march')!
const flat = exercisesById.get('hip-cars')!
const drawing = () => document.querySelector('[data-bone="head"]')

let seat: { [K in keyof Seat]: ReturnType<typeof vi.fn<Seat[K]>> }
let sat: {
  shot: Shot
  host: HTMLElement
  onState: (state: SeatState) => void
}[]
const lastShot = () => seat.update.mock.lastCall?.[0] ?? sat.at(-1)!.shot

beforeEach(async () => {
  await i18n.changeLanguage('es')
  sat = []
  seat = {
    update: vi.fn<Seat['update']>(),
    turn: vi.fn<Seat['turn']>(),
    resetView: vi.fn<Seat['resetView']>(),
    progress: vi.fn<Seat['progress']>(() => 0),
    leave: vi.fn<Seat['leave']>(),
  }
  const stage: Pick<Stage, 'sit'> = {
    sit: (host, shot, onState) => {
      sat.push({ host, shot, onState })
      onState('live')
      return seat
    },
  }
  fake.level = 'full'
  fake.load = () => Promise.resolve(stage)
})

describe('Floki 3D en un ejercicio', () => {
  it('enseña el 3D y no el dibujo', async () => {
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(sat).toHaveLength(1))
    expect(sat[0]!.shot).toMatchObject({
      clip: { id: ninety.id },
      mirror: false,
      paused: false,
      still: false,
      turnable: true,
      floor: 'disc',
    })
    expect(drawing()).toBeNull()
  })

  it('en un aparato sin 3D sale el dibujo', async () => {
    fake.level = 'off'
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(drawing()).toBeInTheDocument())
    expect(sat).toHaveLength(0)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('un ejercicio sin parte 3D sale en dibujo', async () => {
    // Todos la tienen: a este se le quita mientras dura la prueba.
    const clip = exerciseClips.find(({ id }) => id === flat.id)!
    const { depth } = clip
    Object.assign(clip, { depth: undefined })
    try {
      render(<ExerciseDemo exercise={flat} />)
      await waitFor(() => expect(drawing()).toBeInTheDocument())
      expect(sat).toHaveLength(0)
    } finally {
      Object.assign(clip, { depth })
    }
  })

  it('mientras carga se ve su foto, nunca un hueco', async () => {
    fake.load = () => new Promise(() => undefined)
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() =>
      expect(document.querySelector('figure img')).toHaveAttribute(
        'src',
        expect.stringContaining('floki-idle-rebel'),
      ),
    )
    expect(drawing()).toBeNull()
  })

  it('si la carga se alarga, sale el dibujo sin esperar más', async () => {
    fake.load = () => new Promise(() => undefined)
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(drawing()).toBeInTheDocument(), {
      timeout: 4000,
    })
    expect(document.querySelector('figure img')).toBeNull()
  })

  it('en vivo no queda la foto debajo', async () => {
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(sat).toHaveLength(1))
    expect(document.querySelector('figure img')).toBeNull()
  })

  it('si la carga falla sale el dibujo, sin error a la vista', async () => {
    fake.load = () => Promise.reject(new Error('sin red'))
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(drawing()).toBeInTheDocument())
    expect(screen.queryByText(/sin red/)).toBeNull()
  })

  it('si el 3D se retira a mitad, vuelve el dibujo', async () => {
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(sat).toHaveLength(1))
    act(() => sat[0]!.onState('off'))
    expect(drawing()).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('tapado por otra pantalla espera, sin arrancar el dibujo', async () => {
    render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(sat).toHaveLength(1))
    act(() => sat[0]!.onState('covered'))
    expect(drawing()).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    act(() => sat[0]!.onState('live'))
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('si cambia el ejercicio mientras carga, enseña el último', async () => {
    const stage = await fake.load!()
    let ready: (value: unknown) => void = () => undefined
    fake.load = () => new Promise((resolve) => (ready = resolve))
    const { rerender } = render(<ExerciseDemo exercise={ninety} />)
    await act(async () => {
      await import('@/content/animations')
    })
    rerender(<ExerciseDemo exercise={bridge} />)
    await act(async () => ready(stage))
    await waitFor(() => expect(sat.length).toBeGreaterThan(0))
    expect(lastShot().clip.id).toBe(bridge.id)
  })

  it('pasa el lado, la pausa y el movimiento reducido', async () => {
    const { rerender } = render(<ExerciseDemo exercise={ninety} side="left" />)
    await waitFor(() => expect(sat).toHaveLength(1))
    expect(sat[0]!.shot.mirror).toBe(true)
    rerender(<ExerciseDemo exercise={ninety} side="left" paused />)
    expect(lastShot().paused).toBe(true)
    // La pausa no vuelve a empezar: es el mismo sitio.
    expect(sat).toHaveLength(1)
    expect(seat.leave).not.toHaveBeenCalled()
  })

  it('con movimiento reducido pide la postura quieta', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <ExerciseDemo exercise={ninety} />
      </MotionConfig>,
    )
    await waitFor(() => expect(sat).toHaveLength(1))
    expect(sat[0]!.shot.still).toBe(true)
  })

  it('se gira con un botón y deja desplazar la página', async () => {
    const { container } = render(<ExerciseDemo exercise={ninety} />)
    const button = await screen.findByRole('button', { name: 'Girar a Floki' })
    expect(button).toHaveClass('size-11')
    await userEvent.click(button)
    expect(seat.turn).toHaveBeenCalledOnce()
    expect(sat[0]!.host).toHaveClass('touch-pan-y')
    expect((await axe(container)).violations).toEqual([])
  })

  it('al cerrar deja su sitio', async () => {
    const { unmount } = render(<ExerciseDemo exercise={ninety} />)
    await waitFor(() => expect(sat).toHaveLength(1))
    unmount()
    expect(seat.leave).toHaveBeenCalledOnce()
  })
})
