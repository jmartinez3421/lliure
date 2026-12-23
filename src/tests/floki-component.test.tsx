import { act, render, screen, waitFor } from '@testing-library/react'
import { MotionConfig } from 'framer-motion'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { Floki } from '@/components/mascot3d/Floki'
import type { Seat, SeatState, Shot, Stage } from '@/components/mascot3d/stage'

const fake = vi.hoisted(() => ({
  level: 'full' as 'full' | 'off',
  open: undefined as undefined | (() => Promise<unknown>),
}))
vi.mock('@/components/mascot3d/quality', () => ({
  initialLevel: () => fake.level,
}))
vi.mock('@/components/mascot3d/open-stage', () => ({
  get openStage() {
    return fake.open
  },
}))

const find = (id: string) => WOLF_CLIPS.find((clip) => clip.id === id)!
const idle = find('floki-idle-rebel')
const wink = find('floki-tap-wink')
const drawing = () => document.querySelector('[data-bone="head"]')
const photo = () => document.querySelector('img')

let sat: { shot: Shot; onState: (state: SeatState) => void }[]
let seat: { [K in keyof Seat]: ReturnType<typeof vi.fn<Seat[K]>> }
beforeEach(() => {
  localStorage.clear()
  sat = []
  seat = {
    update: vi.fn<Seat['update']>(),
    turn: vi.fn<Seat['turn']>(),
    resetView: vi.fn<Seat['resetView']>(),
    progress: vi.fn<Seat['progress']>(() => 0),
    leave: vi.fn<Seat['leave']>(),
  }
  const stage: Pick<Stage, 'sit' | 'snapshot'> = {
    sit: (_, shot, onState) => {
      sat.push({ shot, onState })
      return seat
    },
    snapshot: () => 'data:image/webp;base64,propia',
  }
  fake.level = 'full'
  fake.open = () => Promise.resolve(stage)
})
const seated = () => waitFor(() => expect(sat).toHaveLength(1))

describe('Floki en cualquier pantalla', () => {
  it('sin 3D en esta versión sale el dibujo de siempre, con su ropa', () => {
    fake.open = undefined
    render(<Floki clip={idle} outfit={{ neck: 'red-bandana' }} />)
    expect(drawing()).toBeInTheDocument()
    expect(
      document.querySelector('[data-accessory="red-bandana"]'),
    ).toBeInTheDocument()
    expect(photo()).toBeNull()
  })

  it('mientras carga enseña la foto; en vivo, la quita', async () => {
    render(<Floki clip={idle} />)
    expect(photo()).toHaveAttribute('alt', '')
    expect(drawing()).toBeNull()
    await seated()
    act(() => sat[0]!.onState('live'))
    expect(photo()).toBeNull()
    act(() => sat[0]!.onState('covered'))
    expect(photo()).toBeInTheDocument()
    act(() => sat[0]!.onState('off'))
    expect(photo()).toBeInTheDocument()
    expect(drawing()).toBeNull()
  })

  it('sin gráfica se queda en la foto y no pide escenario', async () => {
    fake.level = 'off'
    render(<Floki clip={idle} />)
    await act(() => new Promise((done) => setTimeout(done, 20)))
    expect(photo()).toBeInTheDocument()
    expect(sat).toHaveLength(0)
  })

  it('`photo` no pide escenario nunca', async () => {
    render(<Floki clip={idle} photo />)
    await act(() => new Promise((done) => setTimeout(done, 20)))
    expect(photo()).toBeInTheDocument()
    expect(sat).toHaveLength(0)
  })

  it('pide el escenario con su ropa, su esterilla y su ritmo', async () => {
    const progressAt = () => 0.5
    render(
      <Floki
        clip={idle}
        outfit={{ head: 'rebel-headband' }}
        progressAt={progressAt}
        calm
      />,
    )
    await seated()
    expect(sat[0]!.shot).toMatchObject({
      outfit: { head: 'rebel-headband' },
      floor: 'mat',
      marks: false,
      turnable: false,
      calm: true,
    })
    expect(sat[0]!.shot.progressAt!()).toBe(0.5)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('solo se puede girar donde se pide', async () => {
    render(<Floki clip={idle} turnable />)
    await seated()
    act(() => sat[0]!.onState('live'))
    screen.getByRole('button').click()
    expect(seat.turn).toHaveBeenCalledOnce()
  })

  it('sobre un bloque de color, la flecha usa la tinta del bloque', async () => {
    render(<Floki clip={idle} turnable onTone />)
    await seated()
    act(() => sat[0]!.onState('live'))
    expect(screen.getByRole('button')).toHaveClass('text-tone-ink')
    expect(screen.getByRole('button')).not.toHaveClass('text-muted')
  })

  it('no guarda foto de lo que solo se prueba ni de un gesto', async () => {
    const outfit = { neck: 'red-bandana' }
    render(<Floki clip={idle} outfit={outfit} trying />)
    await seated()
    act(() => sat[0]!.onState('live'))
    render(<Floki clip={wink} outfit={outfit} />)
    await waitFor(() => expect(sat).toHaveLength(2))
    act(() => sat[1]!.onState('live'))
    await act(() => new Promise((done) => setTimeout(done, 600)))
    expect(localStorage).toHaveLength(0)
  })

  it('avisa al acabar aunque no haya 3D ni movimiento', async () => {
    fake.level = 'off'
    const onEnd = vi.fn()
    render(
      <MotionConfig reducedMotion="always">
        <Floki clip={wink} onEnd={onEnd} />
      </MotionConfig>,
    )
    await waitFor(() => expect(onEnd).toHaveBeenCalledOnce(), {
      timeout: 2500,
    })
  })

  it('con ropa guarda su propia foto y la usa la próxima vez', async () => {
    const outfit = { neck: 'red-bandana' }
    const first = render(<Floki clip={idle} outfit={outfit} />)
    await seated()
    act(() => sat[0]!.onState('live'))
    await waitFor(() =>
      expect(
        localStorage.getItem('lliure.floki3d.photo.floki-idle-rebel'),
      ).toContain('propia'),
    )
    first.unmount()
    render(<Floki clip={idle} outfit={outfit} />)
    expect(photo()!.src).toContain('propia')
  })
})
