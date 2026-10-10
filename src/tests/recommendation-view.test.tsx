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
  it('starts the primary routine and reveals alternatives on demand', async () => {
    await i18n.changeLanguage('es')
    const onStart = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <RecommendationView recommendation={recommendation} onStart={onStart} />
      </I18nextProvider>,
    )

    // Una sola acción primaria: solo la rutina principal.
    expect(
      screen.getAllByRole('button', { name: 'Iniciar rutina' }),
    ).toHaveLength(1)

    // Las alternativas se muestran al pedirlas.
    await userEvent.click(
      screen.getByRole('button', { name: /Otras opciones/ }),
    )
    const buttons = screen.getAllByRole('button', { name: 'Iniciar rutina' })
    expect(buttons).toHaveLength(3)

    await userEvent.click(buttons[1]!)
    expect(onStart).toHaveBeenCalledWith(recommendation.alternatives[0])

    await userEvent.click(buttons[2]!)
    expect(onStart).toHaveBeenCalledWith(recommendation.alternatives[1])
  })
})
