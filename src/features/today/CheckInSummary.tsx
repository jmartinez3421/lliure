import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { LevelMeter } from '@/components/charts/LevelMeter'
import { Sparkline } from '@/components/charts/Sparkline'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { checkInTrend, checkInsWithin } from '@/domain/progress/metrics'
import { scoreToLevel } from '@/domain/session/checkin'
import type { DailyCheckIn } from '@/domain/session/types'
import { sportCatalog, sportNameKey } from '@/domain/sports'

type CheckInSummaryProps = {
  checkIn: DailyCheckIn
  onEdit: () => void
  /** Historial de check-ins para dibujar la tendencia de 7 días. */
  history?: DailyCheckIn[]
}

const LEGEND = [
  { key: 'checkIn.pain', dot: 'bg-danger' },
  { key: 'checkIn.fatigue', dot: 'bg-warning' },
  { key: 'checkIn.stiffness', dot: 'bg-accent' },
] as const

export function CheckInSummary({
  checkIn,
  onEdit,
  history = [],
}: CheckInSummaryProps) {
  const { t } = useTranslation()
  const regions = [...new Set([...checkIn.painRegions, ...checkIn.domsRegions])]
  const trend =
    history.length > 0
      ? checkInsWithin(checkInTrend(history), new Date(checkIn.createdAt), 7)
      : []

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('today.checkIn.title')}</SectionTitle>
        <Card.Description>{t('today.checkIn.body')}</Card.Description>
      </Card.Header>
      <Card.Content>
        <div className="flex flex-col gap-3">
          <LevelMeter
            label={t('checkIn.pain')}
            level={scoreToLevel(checkIn.pain)}
            tone="danger"
          />
          <LevelMeter
            label={t('checkIn.fatigue')}
            level={scoreToLevel(checkIn.fatigue)}
            tone="warning"
          />
          <LevelMeter
            label={t('checkIn.stiffness')}
            level={scoreToLevel(checkIn.stiffness)}
            tone="accent"
          />
        </div>

        {trend.length >= 2 ? (
          <div className="mt-4 rounded-2xl border-2 border-border p-3">
            <p className="text-xs text-muted">{t('today.trend.title')}</p>
            <div className="mt-1">
              <Sparkline
                ariaLabel={t('today.trend.title')}
                series={[
                  {
                    values: trend.map((point) => point.pain),
                    tone: 'text-danger',
                    label: t('checkIn.pain'),
                  },
                  {
                    values: trend.map((point) => point.fatigue),
                    tone: 'text-warning',
                    label: t('checkIn.fatigue'),
                  },
                  {
                    values: trend.map((point) => point.stiffness),
                    tone: 'text-accent',
                    label: t('checkIn.stiffness'),
                  },
                ]}
              />
            </div>
            <ul className="mt-2 flex flex-wrap gap-3">
              {LEGEND.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center gap-1.5 text-[11px] text-muted"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${item.dot}`}
                    aria-hidden
                  />
                  {t(item.key)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {regions.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {regions.map((region) => (
              <span
                key={region}
                className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-muted"
              >
                {t(`enums.regions.${region}`)}
              </span>
            ))}
          </div>
        ) : null}

        {checkIn.nextActivity ? (
          <p className="mt-3 text-xs text-muted">
            {t('checkIn.nextActivity')}:{' '}
            {checkIn.nextActivity.kind === 'rest'
              ? t('enums.activities.rest')
              : t(sportNameKey(sportCatalog, checkIn.nextActivity.kind))}
          </p>
        ) : null}

        <div className="mt-4">
          <Button variant="secondary" size="sm" onPress={onEdit}>
            {t('today.checkIn.edit')}
          </Button>
        </div>
      </Card.Content>
    </Card>
  )
}
