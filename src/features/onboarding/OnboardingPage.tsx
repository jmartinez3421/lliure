import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function OnboardingPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-center text-foreground">
      <h1 className="text-2xl font-semibold">{t('onboarding.title')}</h1>
      <p className="max-w-md text-sm text-foreground/60">
        {t('bootstrap.body')}
      </p>
      <Link to="/today" className="text-accent underline">
        {t('nav.today')}
      </Link>
    </div>
  )
}
