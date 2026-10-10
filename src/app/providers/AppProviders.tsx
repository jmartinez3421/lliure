import { useEffect, type ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'
import { I18nextProvider, useTranslation } from 'react-i18next'
import i18n from '@/app/i18n'
import type { Repositories } from '@/infrastructure/persistence'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { AnalyticsProvider } from './AnalyticsProvider'
import { NativeShell } from './NativeShell'
import { PersistenceProvider } from './PersistenceProvider'
import { ThemeProvider } from './ThemeProvider'

function LanguageSync() {
  const { i18n: instance } = useTranslation()

  useEffect(() => {
    document.documentElement.lang =
      instance.resolvedLanguage ?? instance.language ?? 'es'
  }, [instance, instance.resolvedLanguage, instance.language])

  return null
}

type AppProvidersProps = {
  children: ReactNode
  repositories?: Repositories
}

export function AppProviders({ children, repositories }: AppProvidersProps) {
  return (
    <ErrorBoundary>
      <I18nextProvider i18n={i18n}>
        <PersistenceProvider repositories={repositories}>
          <AnalyticsProvider>
            <ThemeProvider>
              <MotionConfig reducedMotion="user">
                <LanguageSync />
                <NativeShell />
                {children}
              </MotionConfig>
            </ThemeProvider>
          </AnalyticsProvider>
        </PersistenceProvider>
      </I18nextProvider>
    </ErrorBoundary>
  )
}
