import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AdjustDrawer } from '@/features/today/AdjustDrawer'

function renderDrawer(
  overrides: Partial<Parameters<typeof AdjustDrawer>[0]> = {},
) {
  const props = {
    isOpen: true,
    onOpenChange: vi.fn(),
    onMinutesChange: vi.fn(),
    onFocusGoalChange: vi.fn(),
    onReset: vi.fn(),
    onRecalculate: vi.fn(),
    result: { minutes: 10, exercises: 5 },
    ...overrides,
  }
  render(
    <I18nextProvider i18n={i18n}>
      <AdjustDrawer {...props} />
    </I18nextProvider>,
  )
  return props
}

describe('AdjustDrawer', () => {
  it('applies the duration and the focus as you tap', async () => {
    await i18n.changeLanguage('es')
    const props = renderDrawer({ minutes: 10 })

    await userEvent.click(screen.getByRole('button', { name: '15 min' }))
    expect(props.onMinutesChange).toHaveBeenCalledWith(15)

    await userEvent.click(screen.getByRole('button', { name: 'Recuperación' }))
    expect(props.onFocusGoalChange).toHaveBeenCalledWith('recovery')
  })

  it('closes with Done and with Recalculate', async () => {
    await i18n.changeLanguage('es')
    const props = renderDrawer()

    await userEvent.click(screen.getByRole('button', { name: 'Hecho' }))
    expect(props.onOpenChange).toHaveBeenCalledWith(false)

    await userEvent.click(
      screen.getByRole('button', { name: 'Recalcular con mis datos' }),
    )
    expect(props.onRecalculate).toHaveBeenCalledTimes(1)
  })

  it('offers the reset only when something is adjusted', async () => {
    await i18n.changeLanguage('es')
    const { unmount } = render(
      <I18nextProvider i18n={i18n}>
        <AdjustDrawer
          isOpen
          onOpenChange={vi.fn()}
          onMinutesChange={vi.fn()}
          onFocusGoalChange={vi.fn()}
          onReset={vi.fn()}
          onRecalculate={vi.fn()}
        />
      </I18nextProvider>,
    )
    expect(
      screen.queryByRole('button', { name: 'Usar mi duración habitual' }),
    ).not.toBeInTheDocument()
    unmount()

    const props = renderDrawer({ minutes: 10 })
    await userEvent.click(
      screen.getByRole('button', { name: 'Usar mi duración habitual' }),
    )
    expect(props.onReset).toHaveBeenCalledTimes(1)
  })
})
