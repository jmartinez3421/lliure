import { Button } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

export function PlayerPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-6 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1.5rem)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 1.5rem)',
      }}
    >
      <h1 className="text-2xl font-semibold">{t('pages.player.title')}</h1>
      <p className="text-sm text-foreground/60">{t('common.comingSoon')}</p>
      <Button
        variant="secondary"
        onPress={() => {
          void navigate('/today')
        }}
      >
        {t('pages.player.exit')}
      </Button>
    </div>
  )
}
