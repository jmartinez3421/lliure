import { useEffect, type ReactNode } from 'react'
import { I18nextProvider, useTranslation } from 'react-i18next'
import i18n from '@/app/i18n'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { ThemeProvider } from './ThemeProvider'

function LanguageSync() {
  const { i18n: instance } = useTranslation()

  useEffect(() => {
    document.documentElement.lang =
      instance.resolvedLanguage ?? instance.language ?? 'es'
  }, [instance, instance.resolvedLanguage, instance.language])

  return null
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <LanguageSync />
          {children}
        </ThemeProvider>
      </I18nextProvider>
    </ErrorBoundary>
  )
}
