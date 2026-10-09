import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { scoreToLevel } from '@/domain/session/checkin'
import type { DailyCheckIn } from '@/domain/session/types'

type CheckInSummaryProps = {
  checkIn: DailyCheckIn
  onEdit: () => void
}

function LevelValue({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">
        {scoreToLevel(score)}/5
      </dd>
    </div>
  )
}

export function CheckInSummary({ checkIn, onEdit }: CheckInSummaryProps) {
  const { t } = useTranslation()
  const regions = [...checkIn.painRegions, ...checkIn.domsRegions]

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('today.checkIn.title')}</SectionTitle>
        <Card.Description>{t('today.checkIn.body')}</Card.Description>
      </Card.Header>
      <Card.Content>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <LevelValue label={t('checkIn.pain')} score={checkIn.pain} />
          <LevelValue label={t('checkIn.fatigue')} score={checkIn.fatigue} />
          <LevelValue
            label={t('checkIn.stiffness')}
            score={checkIn.stiffness}
          />
        </dl>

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
            {t(`enums.activities.${checkIn.nextActivity.kind}`)}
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
