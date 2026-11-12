import { useEffect, useState, type ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'
import { I18nextProvider, useTranslation } from 'react-i18next'
import i18n from '@/app/i18n'
import type { Repositories } from '@/infrastructure/persistence'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { AnalyticsProvider } from './AnalyticsProvider'
import { ExerciseCatalogProvider } from './ExerciseCatalogProvider'
import { NativeShell } from './NativeShell'
import { PersistenceProvider } from './PersistenceProvider'
import { useRepositoriesOrNull } from './persistence'
import { ThemeProvider } from './ThemeProvider'

/** Aplica la preferencia de movimiento reducido persistida a Framer Motion. */
function MotionShell({ children }: { children: ReactNode }) {
  const repositories = useRepositoriesOrNull()
  const [reduce, setReduce] = useState(false)

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.settings
      .get()
      .then((settings) => {
        if (active) setReduce(settings?.reducedMotion ?? false)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
      {children}
    </MotionConfig>
  )
}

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
          <ExerciseCatalogProvider>
            <AnalyticsProvider>
              <ThemeProvider>
                <MotionShell>
                  <LanguageSync />
                  <NativeShell />
                  {children}
                </MotionShell>
              </ThemeProvider>
            </AnalyticsProvider>
          </ExerciseCatalogProvider>
        </PersistenceProvider>
      </I18nextProvider>
    </ErrorBoundary>
  )
}
