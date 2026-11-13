import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import i18n from '@/app/i18n'
import type { Recommendation } from '@/domain/recommendation/types'
import type { RoutineExerciseItem } from '@/domain/routine/types'
import { baselineCheckIn } from '@/domain/session/checkin'
import { RecommendationView } from '@/features/today/RecommendationView'

const exerciseItems: RoutineExerciseItem[] = [
  {
    kind: 'exercise',
    exerciseId: 'cat-camel',
    prescription: {
      mode: 'reps',
      sets: 1,
      value: 6,
      unit: 'reps',
      perSide: false,
    },
  },
  {
    kind: 'exercise',
    exerciseId: 'knee-to-wall',
    prescription: {
      mode: 'duration',
      sets: 1,
      value: 30,
      unit: 'seconds',
      perSide: true,
    },
  },
]

const recommendation: Recommendation = {
  status: 'ready',
  primary: {
    id: 'generated-primary',
    titleKey: 'recommendation.routine.primary',
    items: exerciseItems,
    estimatedMinutes: 10,
    origin: 'generated',
  },
  alternatives: [
    {
      id: 'generated-alt-1',
      titleKey: 'recommendation.routine.alternativeShorter',
      items: [{ kind: 'label', label: { es: 'Bloque' } }],
      estimatedMinutes: 7,
      origin: 'generated',
    },
    {
      id: 'generated-alt-2',
      titleKey: 'recommendation.routine.alternativeDifferent',
      items: [{ kind: 'label', label: { es: 'Bloque' } }],
      estimatedMinutes: 4,
      origin: 'generated',
    },
  ],
  reasons: [],
  excludedMethods: [],
}

const withoutExercises: Recommendation = {
  ...recommendation,
  primary: { ...recommendation.primary!, items: [] },
}

const withUnknownExercise: Recommendation = {
  ...recommendation,
  primary: {
    ...recommendation.primary!,
    items: [
      {
        kind: 'exercise',
        exerciseId: 'no-existe',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 5,
          unit: 'reps',
          perSide: false,
        },
      },
    ],
  },
}

function renderCard(
  overrides: Partial<Parameters<typeof RecommendationView>[0]> = {},
) {
  const props = {
    recommendation,
    onStart: vi.fn(),
    ...overrides,
  }
  const { unmount } = render(
    <I18nextProvider i18n={i18n}>
      <RecommendationView {...props} />
    </I18nextProvider>,
  )
  return { ...props, unmount }
}

describe('RecommendationView', () => {
  it('starts the primary routine and delegates the alternatives to the sheet', async () => {
    await i18n.changeLanguage('es')
    const props = renderCard({ onOpenAlternatives: vi.fn() })

    // Una sola acción primaria: solo la rutina principal.
    const startButtons = screen.getAllByRole('button', {
      name: 'Iniciar rutina',
    })
    expect(startButtons).toHaveLength(1)

    await userEvent.click(startButtons[0]!)
    expect(props.onStart).toHaveBeenCalledWith(recommendation.primary)

    // Las alternativas viven en la hoja, no en la tarjeta.
    await userEvent.click(screen.getByRole('button', { name: 'Otra opción' }))
    expect(props.onOpenAlternatives).toHaveBeenCalledTimes(1)
    expect(
      screen.getAllByRole('button', { name: 'Iniciar rutina' }),
    ).toHaveLength(1)
  })

  it('shows the exercises inline and hides them again', async () => {
    await i18n.changeLanguage('es')
    renderCard()

    const trigger = screen.getByRole('button', {
      name: 'Ver los 2 ejercicios',
    })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)

    await userEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('button', { name: 'Ocultar ejercicios' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    await userEvent.click(
      screen.getByRole('button', { name: 'Ocultar ejercicios' }),
    )
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('closes the exercises when the session starts', async () => {
    await i18n.changeLanguage('es')
    renderCard()

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver los 2 ejercicios' }),
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    await userEvent.click(
      screen.getByRole('button', { name: 'Iniciar rutina' }),
    )
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('collapses the exercises when a sheet opens', async () => {
    await i18n.changeLanguage('es')
    renderCard({ onOpenAlternatives: vi.fn(), onAdjust: vi.fn() })

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver los 2 ejercicios' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Otra opción' }))
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver los 2 ejercicios' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('does not offer the exercise list without exercises', async () => {
    await i18n.changeLanguage('es')
    renderCard({ recommendation: withoutExercises })

    expect(
      screen.queryByRole('button', { name: /^Ver los \d+ ejercicios$/ }),
    ).not.toBeInTheDocument()
  })

  it('renders an unknown exercise as plain text, not a button', async () => {
    await i18n.changeLanguage('es')
    renderCard({ recommendation: withUnknownExercise })

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver los 1 ejercicios' }),
    )
    expect(screen.getByText('no-existe')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Ver instrucciones de no-existe' }),
    ).not.toBeInTheDocument()
  })

  it('titles the routine by its purpose when it has no name', async () => {
    await i18n.changeLanguage('es')
    const first = renderCard()
    expect(screen.getByText('Recuperación y movilidad')).toBeInTheDocument()
    first.unmount()

    renderCard({
      checkIn: baselineCheckIn({
        id: 'test',
        createdAt: new Date().toISOString(),
        availableMinutes: 10,
        activity: 'crossfit',
      }),
    })
    expect(screen.getByText('Preparación para tu sesión')).toBeInTheDocument()
  })

  it('ignores the removed five-minute shortcut', async () => {
    await i18n.changeLanguage('es')
    // El prop se eliminó: si alguien lo reintroduce, el chip no debe volver.
    renderCard({
      onShortSession: vi.fn(),
    } as unknown as Partial<Parameters<typeof RecommendationView>[0]>)

    expect(
      screen.queryByRole('button', { name: 'Tengo 5 min' }),
    ).not.toBeInTheDocument()
  })

  it('has no accessibility violations with the list expanded', async () => {
    await i18n.changeLanguage('es')
    const { container } = render(
      <main>
        <I18nextProvider i18n={i18n}>
          <RecommendationView
            recommendation={recommendation}
            onStart={vi.fn()}
          />
        </I18nextProvider>
      </main>,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Ver los 2 ejercicios' }),
    )
    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
