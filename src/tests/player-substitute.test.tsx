import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it } from 'vitest'
import i18n from '@/app/i18n'
import { PlayerControls } from '@/features/player/PlayerControls'

describe('player substitute control', () => {
  it('shows the substitute action only when available', async () => {
    await i18n.changeLanguage('es')
    render(
      <I18nextProvider i18n={i18n}>
        <PlayerControls
          isPaused={false}
          canPrevious={false}
          canSubstitute
          onPlay={() => undefined}
          onPause={() => undefined}
          onPrevious={() => undefined}
          onSkip={() => undefined}
          onSubstitute={() => undefined}
          onFinish={() => undefined}
          onAbandon={() => undefined}
        />
      </I18nextProvider>,
    )
    expect(
      screen.getByRole('button', { name: 'Cambiar ejercicio' }),
    ).toBeInTheDocument()
  })
})
