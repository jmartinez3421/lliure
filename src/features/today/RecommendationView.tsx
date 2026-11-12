import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { Tag } from '@/components/ui/Tag'
import type {
  GeneratedRoutine,
  Recommendation,
} from '@/domain/recommendation/types'
import type { DailyCheckIn } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { sportCatalog, sportNameKey } from '@/domain/sports'

type RecommendationViewProps = {
  recommendation: Recommendation
  onStart?: (routine: GeneratedRoutine) => void
  checkIn?: DailyCheckIn
  /** Abre la hoja con motivos, ejercicios y cambios. */
  onOpenWhy?: () => void
  /** Abre la hoja con las alternativas. */
  onOpenAlternatives?: () => void
  /** Abre el ajuste rápido (duración / foco). */
  onAdjust?: () => void
  /** Fija la sesión más corta disponible. */
  onShortSession?: () => void
  /** Variante del CTA de inicio; permite una sola acción primaria en Hoy. */
  startVariant?: 'primary' | 'secondary'
}

/**
 * Tarjeta de la sesión de hoy: título, contexto y una única acción primaria.
 * El detalle (motivos, ejercicios, alternativas) vive en `RecommendationSheet`.
 */
export function RecommendationView({
  recommendation,
  onStart,
  checkIn,
  onOpenWhy,
  onOpenAlternatives,
  onAdjust,
  onShortSession,
  startVariant = 'primary',
}: RecommendationViewProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const primary = recommendation.primary

  if (!primary) {
    return <p className="text-sm text-muted">{t('recommendation.empty')}</p>
  }

  const exerciseItems = primary.items.filter((item) => item.kind === 'exercise')

  const contextChips: { key: string; label: string }[] = []
  if (checkIn?.nextActivity && checkIn.nextActivity.kind !== 'rest') {
    contextChips.push({
      key: 'activity',
      label: t(sportNameKey(sportCatalog, checkIn.nextActivity.kind)),
    })
  }
  if (checkIn?.availableMinutes) {
    contextChips.push({
      key: 'minutes',
      label: t('recommendation.context.minutes', {
        count: checkIn.availableMinutes,
      }),
    })
  }

  const textAction =
    'text-sm font-medium text-muted underline-offset-4 hover:underline'

  return (
    <Card>
      <Card.Header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          {t('recommendation.primary')}
        </p>
        <SectionTitle>
          {primary.title
            ? localize(primary.title, locale)
            : t(primary.titleKey)}
        </SectionTitle>
        <Card.Description>
          {t('recommendation.minutes', { count: primary.estimatedMinutes })}
          {' · '}
          {t('recommendation.exercises', { count: exerciseItems.length })}
        </Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">
        {contextChips.length > 0 || onShortSession || onAdjust ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {contextChips.map((chip) => (
              <Tag key={chip.key}>{chip.label}</Tag>
            ))}
            {onShortSession ? (
              <button
                type="button"
                onClick={onShortSession}
                className="inline-flex h-6 items-center rounded-full bg-accent-soft px-2.5 text-[11.5px] font-medium text-accent"
              >
                {t('today.session.short')}
              </button>
            ) : null}
            {onAdjust ? (
              <button
                type="button"
                onClick={onAdjust}
                className="inline-flex h-6 items-center rounded-full bg-surface-secondary px-2.5 text-[11.5px] font-medium text-muted"
              >
                {t('recommendation.adjust')}
              </button>
            ) : null}
          </div>
        ) : null}

        {onStart ? (
          <Button
            variant={startVariant}
            className="min-h-12 rounded-2xl"
            onPress={() => onStart(primary)}
          >
            {t('recommendation.start')}
          </Button>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {onOpenWhy && recommendation.reasons.length > 0 ? (
            <button type="button" onClick={onOpenWhy} className={textAction}>
              {t('today.session.why')}
            </button>
          ) : null}
          {onOpenAlternatives && recommendation.alternatives.length > 0 ? (
            <button
              type="button"
              onClick={onOpenAlternatives}
              className={textAction}
            >
              {t('today.session.other')}
            </button>
          ) : null}
        </div>
      </Card.Content>
    </Card>
  )
}
