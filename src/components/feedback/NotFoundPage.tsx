import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-background p-6 text-center text-foreground">
      <h1 className="text-2xl font-semibold">{t('pages.notFound.title')}</h1>
      <p className="text-sm text-foreground/60">
        {t('pages.notFound.subtitle')}
      </p>
      <Link to="/today" className="text-accent underline">
        {t('nav.today')}
      </Link>
    </div>
  )
}
