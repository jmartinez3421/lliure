import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { BadgeCard } from '@/components/gamification/BadgeCard'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { QuestRow } from '@/components/gamification/QuestRow'
import { TactileButton } from '@/components/gamification/TactileButton'
import { TopStatsBar } from '@/components/gamification/TopStatsBar'
import { XPBar } from '@/components/gamification/XPBar'
import { buildSettings, createDraft } from '@/features/onboarding/model'
import { createRepositories } from '@/infrastructure/persistence/createRepositories'
import { LliureDatabase } from '@/infrastructure/persistence/dexie/db'

const databases: LliureDatabase[] = []
const vibrate = vi.fn()

beforeEach(async () => {
  await i18n.changeLanguage('es')
  vibrate.mockClear()
  // Límite del dispositivo: happy-dom no vibra.
  Object.defineProperty(navigator, 'vibrate', {
    value: vibrate,
    configurable: true,
  })
})

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => db.delete()))
})

async function renderButton(haptics: boolean, isDisabled = false) {
  const db = new LliureDatabase(
    `lliure-tactile-${Math.random().toString(36).slice(2)}`,
  )
  databases.push(db)
  const repositories = createRepositories(db)
  await repositories.settings.save({
    ...buildSettings(createDraft('es')),
    haptics,
  })
  const load = vi.spyOn(repositories.settings, 'get')
  const onPress = vi.fn()
  render(
    <AppProviders repositories={repositories}>
      <TactileButton onPress={onPress} isDisabled={isDisabled}>
        Empezar
      </TactileButton>
    </AppProviders>,
  )
  await waitFor(() => expect(load).toHaveBeenCalled())
  await Promise.all(load.mock.results.map((result) => result.value))
  await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))
  return onPress
}

describe('TactileButton', () => {
  it('ejecuta la acción y vibra', async () => {
    const onPress = await renderButton(true)
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(vibrate).toHaveBeenCalledTimes(1)
  })

  it('no vibra si la háptica está desactivada en Ajustes', async () => {
    const onPress = await renderButton(false)
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('desactivado no hace nada', async () => {
    const onPress = await renderButton(true, true)
    expect(onPress).not.toHaveBeenCalled()
    expect(vibrate).not.toHaveBeenCalled()
  })
})

describe('TopStatsBar', () => {
  it('nombra cada dato sin depender del icono ni del color', () => {
    render(<TopStatsBar streakDays={4} shields={2} crystals={35} level={3} />)
    const items = within(
      screen.getByRole('list', { name: 'Tu progreso' }),
    ).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      '4Racha: 4 días',
      '2Escudos de Escarcha: 2',
      '35Cristales de Escarcha: 35',
      '3Nivel 3',
    ])
  })
})

describe('FlokiBubble', () => {
  it('anuncia sus mensajes sin interrumpir', () => {
    render(<FlokiBubble>Hoy nos movemos.</FlokiBubble>)
    const bubble = screen.getByText('Hoy nos movemos.').closest('[aria-live]')
    expect(bubble).toHaveAttribute('aria-live', 'polite')
    expect(bubble).toHaveTextContent('Floki')
  })
})

describe('XPBar', () => {
  it('expone el avance hacia el siguiente nivel', () => {
    render(<XPBar level={3} current={40} target={100} />)
    const bar = screen.getByRole('progressbar', { name: 'Nivel 3' })
    expect(bar).toHaveAttribute('aria-valuenow', '40')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(screen.getByText('40/100 XP')).toBeInTheDocument()
  })

  it('no se desborda con datos fuera de rango', () => {
    render(<XPBar level={20} current={150} target={0} />)
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '1')
    expect(bar.firstElementChild).toHaveStyle({ width: '100%' })
  })
})

describe('QuestRow', () => {
  const quest = { title: 'Muévete 10 minutos', target: 10, reward: 5 }

  it('en curso muestra avance y premio, sin botón', () => {
    render(<QuestRow {...quest} current={4} status="active" />)
    expect(
      screen.getByRole('progressbar', { name: 'Muévete 10 minutos' }),
    ).toHaveAttribute('aria-valuenow', '4')
    expect(screen.getByText('4/10')).toBeInTheDocument()
    expect(screen.getByText('5 cristales')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('completada se puede recoger', async () => {
    const onClaim = vi.fn()
    render(
      <QuestRow {...quest} current={10} status="claimable" onClaim={onClaim} />,
    )
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Recoger 5 cristales: Muévete 10 minutos',
      }),
    )
    expect(onClaim).toHaveBeenCalledTimes(1)
  })

  it('recogida lo dice con texto y ya no ofrece el botón', () => {
    render(<QuestRow {...quest} current={10} status="claimed" />)
    expect(screen.getByText('Recogido')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('BadgeCard', () => {
  it('distingue con texto lo conseguido de lo pendiente', () => {
    const { rerender } = render(
      <BadgeCard title="Primer Aullido" description="Tu primera sesión" />,
    )
    expect(screen.getByText('Por conseguir')).toBeInTheDocument()
    rerender(
      <BadgeCard
        title="Primer Aullido"
        description="Tu primera sesión"
        unlocked
      />,
    )
    expect(screen.getByText('Conseguido')).toBeInTheDocument()
  })
})

it('el kit completo no tiene problemas de accesibilidad', async () => {
  const { container } = render(
    <main>
      <TopStatsBar streakDays={1} shields={0} crystals={0} level={1} />
      <FlokiBubble>Hola</FlokiBubble>
      <XPBar level={1} current={0} target={50} />
      <QuestRow
        title="Respira"
        current={1}
        target={1}
        reward={5}
        status="claimable"
        onClaim={() => undefined}
      />
      <BadgeCard title="A" description="B" unlocked />
    </main>,
  )
  const results = await axe(container, {
    rules: { 'color-contrast': { enabled: false } },
  })
  expect(results.violations).toEqual([])
})
