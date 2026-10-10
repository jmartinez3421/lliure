import type { TFunction } from 'i18next'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  averageCheckIns,
  checkInsWithin,
  checkInTrend,
  type CheckInPoint,
} from '@/domain/progress/metrics'
import { dayKey, scoreToLevelDecimal } from '@/domain/session/checkin'
import type { DailyCheckIn } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'

type CheckInTrendContentProps = {
  checkIns: DailyCheckIn[]
  nowMs: number
}

const MAX_LEVEL = 5
const AXIS_LEVELS = [5, 4, 3, 2, 1]
const TREND_WINDOW = 3

/** Nivel 1–5 equivalente a una puntuación 0–10 del dominio. */
function levelOf(score: number): number {
  return Math.min(MAX_LEVEL, Math.max(1, score / 2 + 1))
}

/** Altura (%) para un nivel, con la base en el nivel 1. */
function levelToPercent(level: number): number {
  return ((level - 1) / (MAX_LEVEL - 1)) * 100
}

/** Media móvil hacia atrás (incluye el punto actual). */
function movingAverage(values: number[], window = TREND_WINDOW): number[] {
  return values.map((_, index) => {
    const from = Math.max(0, index - window + 1)
    const slice = values.slice(from, index + 1)
    return slice.reduce((total, value) => total + value, 0) / slice.length
  })
}

type CheckInRange = '7' | '30' | '90' | 'all'
const RANGES: CheckInRange[] = ['7', '30', '90', 'all']
/** Máximo de barras diarias antes de agregar por semana. */
const MAX_DAILY_BARS = 30

/** Agrega la serie diaria en medias semanales (para ventanas largas). */
function bucketWeekly(points: CheckInPoint[]): CheckInPoint[] {
  const byWeek = new Map<
    string,
    { pain: number; fatigue: number; stiffness: number; count: number }
  >()
  for (const point of points) {
    const date = new Date(point.date)
    const sinceMonday = (date.getDay() + 6) % 7
    date.setDate(date.getDate() - sinceMonday)
    const key = dayKey(date)
    const entry = byWeek.get(key) ?? {
      pain: 0,
      fatigue: 0,
      stiffness: 0,
      count: 0,
    }
    entry.pain += point.pain
    entry.fatigue += point.fatigue
    entry.stiffness += point.stiffness
    entry.count += 1
    byWeek.set(key, entry)
  }
  return [...byWeek.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, entry]) => ({
      date,
      pain: entry.pain / entry.count,
      fatigue: entry.fatigue / entry.count,
      stiffness: entry.stiffness / entry.count,
    }))
}

function formatDate(date: string, locale: SupportedLocale): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1).toLocaleDateString(
    locale,
    { day: 'numeric', month: 'short' },
  )
}

function LevelMetric({ label, score }: { label: string; score?: number }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">
        {score !== undefined ? `${scoreToLevelDecimal(score)}/5` : '—'}
      </dd>
    </div>
  )
}

type DayLevels = {
  date: string
  pain: number
  fatigue: number
  stiffness: number
}

function DayColumn({
  day,
  locale,
  t,
}: {
  day: DayLevels
  locale: SupportedLocale
  t: TFunction
}) {
  const label = `${formatDate(day.date, locale)} — ${t('progress.checkIns.pain')} ${day.pain}/5, ${t('progress.checkIns.fatigue')} ${day.fatigue}/5, ${t('progress.checkIns.stiffness')} ${day.stiffness}/5`
  return (
    <div
      tabIndex={0}
      aria-label={label}
      className="group relative flex h-full flex-1 items-end justify-center gap-0.5 rounded outline-none focus-visible:bg-surface-secondary/60"
    >
      <span
        className="w-1.5 rounded-t bg-accent"
        style={{ height: `${Math.max(3, levelToPercent(day.pain))}%` }}
      />
      <span
        className="w-1.5 rounded-t bg-brand-secondary"
        style={{ height: `${Math.max(3, levelToPercent(day.fatigue))}%` }}
      />
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-[10px] text-foreground shadow-lg group-hover:block group-focus-within:block"
      >
        <p className="font-medium">{formatDate(day.date, locale)}</p>
        <p className="text-muted">
          {t('progress.checkIns.pain')}: {day.pain}/5
        </p>
        <p className="text-muted">
          {t('progress.checkIns.fatigue')}: {day.fatigue}/5
        </p>
        <p className="text-muted">
          {t('progress.checkIns.stiffness')}: {day.stiffness}/5
        </p>
      </div>
    </div>
  )
}

function toLevels(point: CheckInPoint): DayLevels {
  return {
    date: point.date,
    pain: levelOf(point.pain),
    fatigue: levelOf(point.fatigue),
    stiffness: levelOf(point.stiffness),
  }
}

export function CheckInTrendContent({
  checkIns,
  nowMs,
}: CheckInTrendContentProps) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const [range, setRange] = useState<CheckInRange>('30')
  const points = useMemo(() => checkInTrend(checkIns), [checkIns])
  const filtered = useMemo(
    () =>
      range === 'all'
        ? points
        : checkInsWithin(points, new Date(nowMs), Number(range)),
    [points, nowMs, range],
  )
  const display = useMemo(
    () =>
      filtered.length > MAX_DAILY_BARS ? bucketWeekly(filtered) : filtered,
    [filtered],
  )
  const days = useMemo(() => display.map(toLevels), [display])
  const averages = useMemo(
    () => averageCheckIns(checkInsWithin(points, new Date(nowMs), 7)),
    [points, nowMs],
  )

  const trend = useMemo(() => {
    const feeling = days.map((day) => (day.pain + day.fatigue) / 2)
    return movingAverage(feeling)
  }, [days])

  const trendPoints = trend
    .map((value, index) => {
      const x = ((index + 0.5) / days.length) * 100
      const y = 100 - levelToPercent(value)
      return `${x},${y}`
    })
    .join(' ')

  if (points.length === 0) {
    return <p className="text-sm text-muted">{t('progress.checkIns.empty')}</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2 text-center">
        <LevelMetric
          label={t('progress.checkIns.avgPain')}
          score={averages.avgPain}
        />
        <LevelMetric
          label={t('progress.checkIns.avgFatigue')}
          score={averages.avgFatigue}
        />
        <LevelMetric
          label={t('progress.checkIns.avgStiffness')}
          score={averages.avgStiffness}
        />
      </dl>

      <div
        role="group"
        aria-label={t('progress.range.label')}
        className="flex flex-wrap gap-2"
      >
        {RANGES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={range === option}
            onClick={() => setRange(option)}
            className={[
              'min-h-9 rounded-full border px-3 text-xs transition-colors',
              range === option
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-field-border text-muted',
            ].join(' ')}
          >
            {t(`progress.range.${option}`)}
          </button>
        ))}
      </div>

      {days.length > 0 ? (
        <div>
          <div className="flex gap-1">
            {/* Eje Y */}
            <div className="relative w-4 shrink-0" style={{ height: '5.5rem' }}>
              {AXIS_LEVELS.map((level) => (
                <span
                  key={level}
                  className="absolute right-0 -translate-y-1/2 text-[10px] leading-none tabular-nums text-muted"
                  style={{ bottom: `${levelToPercent(level)}%` }}
                >
                  {level}
                </span>
              ))}
            </div>

            {/* Área de barras + tendencia */}
            <div
              className="relative min-w-0 flex-1"
              style={{ height: '5.5rem' }}
            >
              {AXIS_LEVELS.map((level) => (
                <div
                  key={level}
                  className="absolute inset-x-0 border-t border-border/40"
                  style={{ bottom: `${levelToPercent(level)}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-1">
                {days.map((day) => (
                  <DayColumn key={day.date} day={day} locale={locale} t={t} />
                ))}
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <polyline
                  points={trendPoints}
                  fill="none"
                  stroke="var(--warning)"
                  strokeWidth={1.75}
                  strokeDasharray="3 3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          </div>

          {/* Eje X (día + mes); se omite si hay demasiadas barras. */}
          {days.length <= 20 ? (
            <div className="mt-1 flex gap-1 pl-5">
              {days.map((day) => (
                <span
                  key={day.date}
                  className="flex-1 whitespace-nowrap text-center text-[8px] leading-tight text-muted"
                >
                  {formatDate(day.date, locale)}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-1 flex justify-between pl-5 text-[8px] text-muted">
              <span>{formatDate(days[0]?.date ?? '', locale)}</span>
              <span>
                {formatDate(days[days.length - 1]?.date ?? '', locale)}
              </span>
            </div>
          )}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-accent" />
          {t('progress.checkIns.pain')}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-brand-secondary" />
          {t('progress.checkIns.fatigue')}
        </span>
        <span className="flex items-center gap-1">
          <span
            className="h-0.5 w-4 rounded"
            style={{ backgroundColor: 'var(--warning)' }}
          />
          {t('progress.checkIns.trend')}
        </span>
      </div>
    </div>
  )
}
