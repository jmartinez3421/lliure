import { Card } from '@heroui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import {
  minutesByMethod,
  minutesByRegion,
  type MethodMinutes,
  type RegionMinutes,
} from '@/domain/progress/metrics'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import { CheckInTrendContent } from './CheckInSection'

type TrendsTab = 'checkIn' | 'region' | 'method'

const TABS: TrendsTab[] = ['checkIn', 'region', 'method']

function VolumeBars({
  items,
  labelFor,
  suffix,
  empty,
}: {
  items: { key: string; minutes: number }[]
  labelFor: (key: string) => string
  suffix: string
  empty: string
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted">{empty}</p>
  }
  const max = items[0]?.minutes ?? 1
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-2 text-xs">
          <span className="w-32 shrink-0 text-muted">{labelFor(item.key)}</span>
          <span className="h-2 flex-1 rounded bg-surface-secondary">
            <span
              className="block h-2 rounded bg-accent"
              style={{
                width: `${max > 0 ? Math.round((item.minutes / max) * 100) : 0}%`,
              }}
            />
          </span>
          <span className="w-16 text-right tabular-nums text-muted">
            {item.minutes} {suffix}
          </span>
        </li>
      ))}
    </ul>
  )
}

type TrendsSectionProps = {
  sessions: SessionLog[]
  checkIns: DailyCheckIn[]
  nowMs: number
}

/**
 * Vista única de tendencias: sensaciones (check-in) y volumen por región/método
 * en una sola tarjeta con pestañas, en lugar de varias tarjetas separadas.
 */
export function TrendsSection({
  sessions,
  checkIns,
  nowMs,
}: TrendsSectionProps) {
  const { t } = useTranslation()
  const { exercises } = useExerciseCatalog()
  const [tab, setTab] = useState<TrendsTab>('checkIn')

  const regionMinutes: RegionMinutes[] = useMemo(
    () => minutesByRegion(sessions, exercises),
    [sessions, exercises],
  )
  const methodMinutes: MethodMinutes[] = useMemo(
    () => minutesByMethod(sessions, exercises),
    [sessions, exercises],
  )

  const regionItems = regionMinutes.map((item) => ({
    key: item.region,
    minutes: item.minutes,
  }))
  const methodItems = methodMinutes.map((item) => ({
    key: item.method,
    minutes: item.minutes,
  }))

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('progress.trends.title')}</SectionTitle>
        <Card.Description>{t('progress.trends.help')}</Card.Description>
      </Card.Header>
      <Card.Content>
        <div
          role="tablist"
          aria-label={t('progress.trends.title')}
          className="mb-4 flex gap-1 rounded-full bg-surface-secondary p-1"
        >
          {TABS.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={[
                'min-h-10 flex-1 rounded-full px-3 text-[12.5px] font-medium transition-colors',
                tab === value
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted hover:text-foreground',
              ].join(' ')}
            >
              {t(`progress.trends.tabs.${value}`)}
            </button>
          ))}
        </div>

        {tab === 'checkIn' ? (
          <CheckInTrendContent checkIns={checkIns} nowMs={nowMs} />
        ) : null}
        {tab === 'region' ? (
          <VolumeBars
            items={regionItems}
            labelFor={(key) => t(`enums.regions.${key}`)}
            suffix={t('progress.minutesShort')}
            empty={t('progress.sessions.empty')}
          />
        ) : null}
        {tab === 'method' ? (
          <VolumeBars
            items={methodItems}
            labelFor={(key) => t(`enums.methods.${key}`)}
            suffix={t('progress.minutesShort')}
            empty={t('progress.sessions.empty')}
          />
        ) : null}
      </Card.Content>
    </Card>
  )
}
