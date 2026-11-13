import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card } from '@heroui/react'
import { DailyBars } from '@/components/charts/DailyBars'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  WaveIcon,
} from '@/components/ui/icons'
import {
  BREATHING_RANGES,
  breathingSeries,
  breathingWindow,
  breathingWindowTotal,
  canGoBackInTime,
  type BreathingRangeId,
} from '@/domain/breathing'
import type { BreathingSessionLog } from '@/domain/breathing/types'

type BreathingEvolutionProps = {
  sessions: BreathingSessionLog[]
  nowMs: number
}

/**
 * Evolución de minutos respirados. Permite moverse por ventanas temporales
 * (7/30/90 días e histórico) hacia atrás y hacia delante, no solo la semana
 * actual. Muestra un empty state por ventana cuando no hay datos.
 */
export function BreathingEvolution({
  sessions,
  nowMs,
}: BreathingEvolutionProps) {
  const { t } = useTranslation()
  const [range, setRange] = useState<BreathingRangeId>('7')
  const [offset, setOffset] = useState(0)

  const now = useMemo(() => new Date(nowMs), [nowMs])
  const timeWindow = useMemo(
    () => breathingWindow(now, range, offset, sessions),
    [now, range, offset, sessions],
  )
  const days = useMemo(
    () => breathingSeries(sessions, timeWindow.start, timeWindow.end),
    [sessions, timeWindow],
  )
  const total = breathingWindowTotal(days)
  const isEmpty = total === 0
  const canBack = range !== 'all' && canGoBackInTime(sessions, timeWindow.start)
  const canForward = range !== 'all' && offset > 0

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('breathing.evolution.title')}</SectionTitle>
        <Card.Description>{t('breathing.evolution.help')}</Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">
        <div
          role="group"
          aria-label={t('breathing.evolution.rangeLabel')}
          className="flex gap-1 rounded-full bg-surface-secondary p-1"
        >
          {BREATHING_RANGES.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={range === option.id}
              onClick={() => {
                setRange(option.id)
                setOffset(0)
              }}
              className={[
                'min-h-10 flex-1 rounded-full px-2 text-[12.5px] font-medium transition-colors',
                range === option.id
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted hover:text-foreground',
              ].join(' ')}
            >
              {t(`breathing.evolution.range.${option.id}`)}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            isIconOnly
            size="sm"
            variant="secondary"
            aria-label={t('breathing.evolution.previous')}
            isDisabled={!canBack}
            onPress={() => setOffset((value) => value + 1)}
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </Button>
          <span className="text-xs tabular-nums text-muted">
            {timeWindow.start.toLocaleDateString()} –{' '}
            {timeWindow.end.toLocaleDateString()}
          </span>
          <Button
            isIconOnly
            size="sm"
            variant="secondary"
            aria-label={t('breathing.evolution.next')}
            isDisabled={!canForward}
            onPress={() => setOffset((value) => Math.max(0, value - 1))}
          >
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
        </div>

        {isEmpty ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-secondary text-accent">
              <WaveIcon className="h-6 w-6" />
            </span>
            <p className="text-sm text-muted">
              {t('breathing.evolution.empty')}
            </p>
          </div>
        ) : (
          <>
            <DailyBars
              days={days}
              ariaLabel={t('breathing.evolution.summary', { count: total })}
            />
            <p className="text-xs text-muted">
              {t('breathing.evolution.total', { count: total })}
            </p>
          </>
        )}
      </Card.Content>
    </Card>
  )
}
