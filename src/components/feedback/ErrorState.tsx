import { Button } from '@heroui/react'
import { useTranslation } from 'react-i18next'

type ErrorStateProps = {
  title?: string
  description?: string
  onRetry?: () => void
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h2 className="text-lg font-medium text-foreground">
        {title ?? t('common.error')}
      </h2>
      {description ? (
        <p className="max-w-md text-sm text-foreground/70">{description}</p>
      ) : null}
      {onRetry ? (
        <Button variant="secondary" onPress={onRetry}>
          {t('actions.retry')}
        </Button>
      ) : null}
    </div>
  )
}
