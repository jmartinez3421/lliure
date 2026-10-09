import { useTranslation } from 'react-i18next'
import { supportedLanguages, type SupportedLanguage } from '@/app/i18n'
import { Select } from '@/components/ui/Select'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? i18n.language) as SupportedLanguage
  const value = supportedLanguages.includes(current)
    ? current
    : supportedLanguages[0]

  return (
    <label className="text-sm">
      <span className="sr-only">{t('language.label')}</span>
      <Select
        controlSize="sm"
        fullWidth={false}
        value={value}
        aria-label={t('language.label')}
        onChange={(event) => {
          void i18n.changeLanguage(event.target.value)
        }}
      >
        {supportedLanguages.map((language) => (
          <option key={language} value={language}>
            {t(`language.${language}`)}
          </option>
        ))}
      </Select>
    </label>
  )
}
