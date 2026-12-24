import 'fake-indexeddb/auto'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { EmptyState } from '@/components/feedback/EmptyState'
import type { FlokiProps } from '@/components/mascot3d/Floki'
import { findProtocol } from '@/content/wellness'
import type { FlokiLine } from '@/domain/gamification'
import { FlokiStage } from '@/features/today/FlokiStage'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const shown = vi.hoisted(() => ({ props: [] as FlokiProps[] }))
vi.mock('@/components/mascot3d/Floki', () => ({
  Floki: (props: FlokiProps) => {
    shown.props.push(props)
    return <div data-floki={props.clip.id} />
  },
}))

const databases: LliureDatabase[] = []
let clock = 0
beforeEach(async () => {
  await i18n.changeLanguage('es')
  shown.props = []
  clock = 1_000
})
afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})
const last = () => shown.props.at(-1)!

function open(path: string) {
  const db = new LliureDatabase(
    `lliure-floki-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  render(
    <AppProviders repositories={createRepositories(db)}>
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: [path] })}
      />
    </AppProviders>,
  )
}

describe('Floki en Senda', () => {
  const line = (tired: boolean) =>
    ({ key: 'floki.lines.morning', tired }) as unknown as FlokiLine
  const show = (tired = false) =>
    render(
      <FlokiStage
        title="Hola"
        date="hoy"
        hour={10}
        line={line(tired)}
        outfit={{ neck: 'red-bandana' }}
      />,
    )

  it('descansa o se cansa según el día, con su ropa puesta', () => {
    show()
    expect(last()).toMatchObject({
      clip: { id: 'floki-idle-rebel' },
      outfit: { neck: 'red-bandana' },
    })
    expect(last().turnable).toBeFalsy()
    show(true)
    expect(last().clip.id).toBe('floki-idle-tired')
  })

  it('guiña a cada toque y siempre vuelve al reposo', async () => {
    show()
    const button = screen.getByRole('button')
    const takes = new Set<number | undefined>()
    for (let i = 0; i < 5; i += 1) {
      await userEvent.click(button)
      expect(last().clip.id).toBe('floki-tap-wink')
      takes.add(last().take)
    }
    expect(takes.size).toBe(5)
    act(() => last().onEnd!())
    expect(last().clip.id).toBe('floki-idle-rebel')
  })
})

describe('Floki en el resto de pantallas', () => {
  it('en los avisos pequeños es una foto', () => {
    render(<EmptyState message="Nada todavía" mood="tired" />)
    expect(last()).toMatchObject({
      clip: { id: 'floki-idle-tired' },
      photo: true,
    })
  })

  it('en Calma medita', async () => {
    open('/wellness')
    await screen.findByRole('heading', { name: 'Calma', level: 1 })
    // El de la cabecera se mueve; el del aviso de «sin datos» es una foto.
    const [moving, still] = [false, true].map((photo) =>
      shown.props.filter((props) => Boolean(props.photo) === photo),
    )
    expect(new Set(moving!.map(({ clip }) => clip.id))).toEqual(
      new Set(['floki-meditate-lotus']),
    )
    expect(still!.length).toBeGreaterThan(0)
    expect(document.querySelectorAll('[data-floki]')).toHaveLength(2)
  })
})

describe('Floki en una práctica', () => {
  const advance = async (ms: number) => {
    clock += ms
    await act(() => new Promise((resolve) => setTimeout(resolve, 260)))
  }
  const start = async (slug: string) => {
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
    open(`/wellness/play/${slug}?min=5`)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Empezar' }),
    )
    await waitFor(() => expect(last().calm).toBe(true))
  }

  it('respira al ritmo exacto y al pausar se queda a medias', async () => {
    await start('coherence')
    expect(last().clip.id).toBe('floki-breathe-cycle')
    await advance(1500)
    const half = last().progressAt!()
    expect(half).toBeGreaterThan(0.1)
    expect(half).toBeLessThan(0.9)

    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    await waitFor(() => expect(last().paused).toBe(true))
    const frozen = last().progressAt!()
    clock += 2000
    expect(last().progressAt!()).toBeCloseTo(frozen)
  })

  it('en una meditación tumbada, se tumba', async () => {
    const lying = ['wolf-mind', 'deep-rest', 'nsdr', 'body-scan'].find(
      (slug) => {
        const protocol = findProtocol(slug)
        return (
          protocol && 'posture' in protocol && protocol.posture === 'supine'
        )
      },
    )
    if (!lying) throw new Error('No hay ninguna práctica tumbada')
    await start(lying)
    expect(last().clip.id).toBe('floki-rest-supine')
    expect(last().progressAt).toBeUndefined()
  })
})
