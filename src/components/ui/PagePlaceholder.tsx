import { useTranslation } from 'react-i18next'

type PagePlaceholderProps = {
  titleKey: string
  subtitleKey: string
}

export function PagePlaceholder({
  titleKey,
  subtitleKey,
}: PagePlaceholderProps) {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{t(titleKey)}</h1>
      <p className="text-sm text-foreground/60">{t(subtitleKey)}</p>
      <p className="mt-4 text-xs uppercase tracking-wide text-foreground/40">
        {t('common.comingSoon')}
      </p>
    </section>
  )
}
