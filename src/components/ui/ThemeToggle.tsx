import { Button } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { useAppTheme, type AppTheme } from '@/app/providers/theme'

const themeOrder: AppTheme[] = ['dark', 'light', 'system']

export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, setTheme } = useAppTheme()

  const currentIndex = themeOrder.indexOf(theme as AppTheme)
  const next =
    themeOrder[(currentIndex + 1 + themeOrder.length) % themeOrder.length] ??
    'dark'

  const label = `${t('theme.label')}: ${t(`theme.${theme}`)}`

  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={label}
      onPress={() => setTheme(next)}
    >
      {t(`theme.${theme}`)}
    </Button>
  )
}
