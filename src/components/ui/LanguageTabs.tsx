import { ProgressBar, Tabs } from '@heroui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@/domain/shared/locales'

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3.5"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

function PendingIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="size-3.5"
    >
      <circle cx="12" cy="12" r="8" strokeDasharray="3 3" />
    </svg>
  )
}

export type LanguageTabsProps = {
  selectedKey: SupportedLocale
  onSelectionChange: (locale: SupportedLocale) => void
  getComplete: (locale: SupportedLocale) => boolean
  hasError?: boolean
  ariaLabel: string
  renderPanel: (locale: SupportedLocale) => ReactNode
}

/**
 * Editor multilingüe compartido por el formulario de ejercicios propios.
 * Adaptado de `LanguageTabs` de SnapQr a los tokens de Lliure.
 */
export function LanguageTabs({
  selectedKey,
  onSelectionChange,
  getComplete,
  hasError = false,
  ariaLabel,
  renderPanel,
}: LanguageTabsProps) {
  const { t } = useTranslation()

  return (
    <Tabs
      className="w-full"
      selectedKey={selectedKey}
      onSelectionChange={(key) =>
        onSelectionChange(String(key) as SupportedLocale)
      }
    >
      <Tabs.ListContainer>
        <Tabs.List aria-label={ariaLabel}>
          {SUPPORTED_LOCALES.map((code) => {
            const complete = getComplete(code)
            return (
              <Tabs.Tab key={code} id={code}>
                <Tabs.Indicator />
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-accent">
                    {code}
                  </span>
                  <span>{t(`language.${code}`)}</span>
                  <span
                    className={
                      complete
                        ? 'text-success'
                        : hasError
                          ? 'text-danger'
                          : 'text-muted'
                    }
                  >
                    {complete ? <CheckIcon /> : <PendingIcon />}
                    <span className="sr-only">
                      {complete
                        ? t('customExercises.languageComplete')
                        : t('customExercises.languagePending')}
                    </span>
                  </span>
                </span>
              </Tabs.Tab>
            )
          })}
        </Tabs.List>
      </Tabs.ListContainer>

      {SUPPORTED_LOCALES.map((code) => (
        <Tabs.Panel key={code} id={code}>
          {renderPanel(code)}
        </Tabs.Panel>
      ))}
    </Tabs>
  )
}

/** Resumen compacto del estado de traducción. */
export function LanguageProgress({
  completed,
  total,
}: {
  completed: number
  total: number
}) {
  const { t } = useTranslation()
  const label = t('customExercises.languagesProgress', { completed, total })

  return (
    <div className="flex items-center gap-3 px-1 text-xs text-muted">
      <span>{label}</span>
      <div className="w-full max-w-44 flex-1">
        <ProgressBar
          value={completed}
          minValue={0}
          maxValue={total}
          color={completed === total ? 'success' : 'accent'}
          size="sm"
          aria-label={label}
        >
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      </div>
    </div>
  )
}
