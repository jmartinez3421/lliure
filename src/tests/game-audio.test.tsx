import 'fake-indexeddb/auto'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { QuestRow } from '@/components/gamification/QuestRow'
import { TactileButton } from '@/components/gamification/TactileButton'
import { Celebration } from '@/features/gamification/Celebration'
import { countdownSecond } from '@/features/player/countdown'
import { buildSettings, createDraft } from '@/features/onboarding/model'
import {
  SOUND_NAMES,
  SOUNDS,
  playSound,
} from '@/infrastructure/audio/gameAudio'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'
import type { SessionLog } from '@/domain/session/types'

vi.mock('@/infrastructure/audio/gameAudio', async (original) => {
  const actual =
    await original<typeof import('@/infrastructure/audio/gameAudio')>()
  return { ...actual, playSound: vi.fn(actual.playSound) }
})

const databases: LliureDatabase[] = []
beforeEach(async () => {
  await i18n.changeLanguage('es')
  vi.mocked(playSound).mockClear()
})
afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function repositoriesWith(sound: boolean) {
  const db = new LliureDatabase(
    `lliure-sound-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.settings.save({
    ...buildSettings(createDraft('es')),
    sound,
  })
  return repositories
}
const played = () => vi.mocked(playSound).mock.calls.map(([name]) => name)

describe('paleta', () => {
  it('cada efecto es corto y no satura', () => {
    for (const name of SOUND_NAMES) {
      const notes = SOUNDS[name]
      expect(notes.length, name).toBeGreaterThan(0)
      const end = Math.max(...notes.map((note) => note.at + note.length))
      expect(end, name).toBeLessThanOrEqual(1.8)
      for (const { at } of notes) {
        const together = notes
          .filter((note) => note.at <= at && at < note.at + note.length)
          .reduce((sum, note) => sum + note.volume, 0)
        expect(together, name).toBeLessThanOrEqual(0.5)
      }
    }
  })

  it('sin Web Audio calla y no falla', () => {
    expect(() => playSound('levelUp')).not.toThrow()
  })

  it.each([
    [50, 1],
    [5_000, 0],
  ])(
    'si el audio tarda %i ms en desbloquearse, suenan %i',
    async (delay, count) => {
      let unlock = () => {}
      const createOscillator = vi.fn(() => ({
        frequency: param(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }))
      class BlockedContext {
        state = 'suspended'
        currentTime = 0
        createOscillator = createOscillator
        createGain = () => ({ gain: param(), connect: vi.fn() })
        resume = () => new Promise<void>((resolve) => (unlock = resolve))
      }
      vi.stubGlobal('AudioContext', BlockedContext)
      const clock = vi.spyOn(performance, 'now').mockReturnValue(0)
      vi.resetModules()
      const audio = await vi.importActual<
        typeof import('@/infrastructure/audio/gameAudio')
      >('@/infrastructure/audio/gameAudio')
      audio.playSound('tap')
      clock.mockReturnValue(delay)
      unlock()
      await Promise.resolve()
      await Promise.resolve()
      clock.mockRestore()
      vi.unstubAllGlobals()
      expect(createOscillator).toHaveBeenCalledTimes(count)
    },
  )
})

describe('cuenta atrás', () => {
  it('avisa en los tres últimos segundos', () => {
    expect(countdownSecond(3_400, 30_000)).toBeUndefined()
    expect(countdownSecond(3_000, 30_000)).toBe(3)
    expect(countdownSecond(1_500, 30_000)).toBe(2)
    expect(countdownSecond(400, 30_000)).toBe(1)
    expect(countdownSecond(0, 30_000)).toBeUndefined()
  })

  it('no la hace en pasos tan cortos que sonarían enteros', () => {
    expect(countdownSecond(2_000, 4_000)).toBeUndefined()
    expect(countdownSecond(2_000, 5_000)).toBe(2)
  })
})

describe('en la app', () => {
  it('los botones principales y las recompensas suenan distinto', async () => {
    render(
      <AppProviders repositories={await repositoriesWith(true)}>
        <TactileButton>Iniciar</TactileButton>
        <QuestRow
          title="Muévete"
          current={1}
          target={1}
          reward={5}
          status="claimable"
        />
      </AppProviders>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    await waitFor(() => expect(played()).toEqual(['tap']))
    await userEvent.click(screen.getByRole('button', { name: /^Recoger/ }))
    await waitFor(() => expect(played()).toEqual(['tap', 'crystal']))
  })

  it('con «Sonido» desactivado no suena nada', async () => {
    const onPress = vi.fn()
    render(
      <AppProviders repositories={await repositoriesWith(false)}>
        <TactileButton onPress={onPress}>Iniciar</TactileButton>
        <Celebration practice={{ kind: 'movement', log: session(10) }} />
      </AppProviders>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    await screen.findByText('¡Nivel 2!')
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(onPress).toHaveBeenCalled()
    expect(played()).toEqual([])
  })

  it.each([
    [10, 'levelUp'],
    [5, 'badge'],
  ] as const)(
    'celebra %i minutos con «%s», una sola vez',
    async (minutes, name) => {
      render(
        <AppProviders repositories={await repositoriesWith(true)}>
          <Celebration practice={{ kind: 'movement', log: session(minutes) }} />
        </AppProviders>,
      )
      await waitFor(() => expect(played()).toEqual([name]))
      await new Promise((resolve) => setTimeout(resolve, 600))
      expect(played()).toEqual([name])
    },
  )

  it('sin nada hecho no hay fanfarria', async () => {
    render(
      <AppProviders repositories={await repositoriesWith(true)}>
        <Celebration practice={{ kind: 'movement', log: session(0) }} />
      </AppProviders>,
    )
    await screen.findByText(/No ha dado tiempo/)
    expect(played()).toEqual([])
  })
})

const param = () => ({
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
})

function session(minutes: number): SessionLog {
  const now = new Date().toISOString()
  return {
    id: 's1',
    startedAt: now,
    completedAt: now,
    plannedItems: [],
    completedItems: [
      {
        exerciseId: 'cat-camel',
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 60,
          unit: 'seconds',
          perSide: false,
        },
        completedSets: minutes > 0 ? 1 : 0,
        completedSeconds: minutes * 60,
        skipped: minutes === 0,
        status: minutes > 0 ? 'completed' : 'skipped',
      },
    ],
    completionConfidence: 'exact',
  }
}
