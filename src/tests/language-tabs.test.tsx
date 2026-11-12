import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import { AppProviders } from '@/app/providers/AppProviders'
import { LanguageProgress, LanguageTabs } from '@/components/ui/LanguageTabs'

beforeEach(async () => {
  await i18n.changeLanguage('es')
})

describe('LanguageTabs', () => {
  it('shows locale state and reports selection', async () => {
    const onChange = vi.fn()
    render(
      <AppProviders>
        <LanguageTabs
          selectedKey="es"
          onSelectionChange={onChange}
          getComplete={(code) => code === 'es'}
          ariaLabel="Idiomas"
          renderPanel={(code) => <p>panel {code}</p>}
        />
      </AppProviders>,
    )

    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(screen.getByText('Traducción completa')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /Català/ }))
    expect(onChange).toHaveBeenCalledWith('ca')
  })
})

describe('LanguageProgress', () => {
  it('reports how many locales are complete', () => {
    render(
      <AppProviders>
        <LanguageProgress completed={2} total={3} />
      </AppProviders>,
    )
    expect(screen.getByText('2 de 3 idiomas completos')).toBeInTheDocument()
  })
})
