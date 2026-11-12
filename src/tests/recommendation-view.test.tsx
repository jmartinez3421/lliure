import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/app/i18n'
import type { Recommendation } from '@/domain/recommendation/types'
import { RecommendationView } from '@/features/today/RecommendationView'

const recommendation: Recommendation = {
  status: 'ready',
  primary: {
    id: 'generated-primary',
    titleKey: 'recommendation.routine.primary',
    items: [],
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

describe('RecommendationView', () => {
  it('starts the primary routine and delegates the alternatives to the sheet', async () => {
    await i18n.changeLanguage('es')
    const onStart = vi.fn()
    const onOpenAlternatives = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <RecommendationView
          recommendation={recommendation}
          onStart={onStart}
          onOpenAlternatives={onOpenAlternatives}
        />
      </I18nextProvider>,
    )

    // Una sola acción primaria: solo la rutina principal.
    const startButtons = screen.getAllByRole('button', {
      name: 'Iniciar rutina',
    })
    expect(startButtons).toHaveLength(1)

    await userEvent.click(startButtons[0]!)
    expect(onStart).toHaveBeenCalledWith(recommendation.primary)

    // Las alternativas viven en la hoja, no en la tarjeta.
    await userEvent.click(screen.getByRole('button', { name: 'Otra opción' }))
    expect(onOpenAlternatives).toHaveBeenCalledTimes(1)
    expect(
      screen.getAllByRole('button', { name: 'Iniciar rutina' }),
    ).toHaveLength(1)
  })
})
