import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

export function TodayPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{t('pages.today.title')}</h1>
        <p className="text-sm text-foreground/60">
          {t('pages.today.subtitle')}
        </p>
      </div>

      <Card>
        <Card.Header>
          <Card.Title>{t('bootstrap.heading')}</Card.Title>
          <Card.Description>{t('bootstrap.body')}</Card.Description>
        </Card.Header>
        <Card.Content>
          <Button
            variant="primary"
            onPress={() => {
              void navigate('/onboarding')
            }}
          >
            {t('onboarding.start')}
          </Button>
        </Card.Content>
      </Card>
    </section>
  )
}
