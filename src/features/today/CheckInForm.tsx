import { Button } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/ui/NumberInput'
import { Select } from '@/components/ui/Select'
import { RED_FLAGS, type RedFlagId } from '@/domain/safety/types'
import { sportCatalog } from '@/domain/sports'
import { levelToScore, scoreToLevel } from '@/domain/session/checkin'
import type { ActivityKind, DailyCheckIn } from '@/domain/session/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'
import { useAnalytics } from '@/hooks/useAnalytics'
import { newId } from '@/lib/id'
import { nowIso } from '@/lib/time'

const ACTIVITY_KINDS: ActivityKind[] = [
  ...sportCatalog.sports.map((sport) => sport.id),
  'rest',
]

const REGIONS: BodyRegion[] = [
  'ankle-foot',
  'knee',
  'hip-adductors',
  'thoracic-spine',
  'shoulder-scapula',
  'wrist-elbow',
  'neck',
  'full-body',
]

const MIN_MINUTES = 5
const MAX_MINUTES = 90

function toggle<T>(list: T[], value: T, enabled: boolean): T[] {
  if (enabled) return list.includes(value) ? list : [...list, value]
  return list.filter((item) => item !== value)
}

function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 10,
  step = 1,
}: {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <label
      className="flex items-center justify-between gap-3 text-sm"
      htmlFor={id}
    >
      <span>{label}</span>
      <NumberInput
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        className="w-20 rounded border border-field-border bg-surface px-2 py-1 text-right text-foreground"
      />
    </label>
  )
}

type LevelTone = 'danger' | 'warning' | 'accent'

const TONE_COLOR: Record<LevelTone, string> = {
  danger: 'var(--danger)',
  warning: 'var(--warning)',
  accent: 'var(--accent)',
}

const TONE_FILL: Record<LevelTone, string> = {
  danger: 'bg-danger',
  warning: 'bg-warning',
  accent: 'bg-accent',
}

function LevelSlider({
  id,
  label,
  value,
  onChange,
  tone,
}: {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  tone: LevelTone
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id}>{label}</label>
        <span className="tabular-nums text-muted">{value}/5</span>
      </div>
      <input
        id={id}
        type="range"
        min={1}
        max={5}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full"
        style={{ accentColor: TONE_COLOR[tone] }}
      />
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={[
              'h-1.5 flex-1 rounded-full transition-colors',
              step <= value ? TONE_FILL[tone] : 'bg-surface-secondary',
            ].join(' ')}
          />
        ))}
      </div>
    </div>
  )
}

function Chip({
  label,
  selected,
  onToggle,
  tone = 'default',
}: {
  label: string
  selected: boolean
  onToggle: (selected: boolean) => void
  tone?: 'default' | 'danger'
}) {
  const selectedClass =
    tone === 'danger'
      ? 'border-danger bg-danger-soft text-danger'
      : 'border-accent bg-accent-soft text-accent'
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(!selected)}
      className={[
        'min-h-9 rounded-full border px-3 text-xs transition-colors',
        selected ? selectedClass : 'border-field-border text-muted',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

type CheckInFormProps = {
  availableMinutesDefault: number
  initial?: DailyCheckIn
  onSubmit: (checkIn: DailyCheckIn) => void
  onCancel?: () => void
}

export function CheckInForm({
  availableMinutesDefault,
  initial,
  onSubmit,
  onCancel,
}: CheckInFormProps) {
  const { t } = useTranslation()
  const track = useAnalytics()
  const [pain, setPain] = useState(initial ? scoreToLevel(initial.pain) : 1)
  const [fatigue, setFatigue] = useState(
    initial ? scoreToLevel(initial.fatigue) : 2,
  )
  const [stiffness, setStiffness] = useState(
    initial ? scoreToLevel(initial.stiffness) : 2,
  )
  const [minutes, setMinutes] = useState(
    initial?.availableMinutes ?? availableMinutesDefault,
  )
  const [activityKind, setActivityKind] = useState<ActivityKind | 'none'>(
    initial?.nextActivity?.kind ?? 'none',
  )
  const [startsIn, setStartsIn] = useState(
    initial?.nextActivity?.startsInMinutes ?? 120,
  )
  const [redFlags, setRedFlags] = useState<RedFlagId[]>(
    (initial?.redFlags as RedFlagId[] | undefined) ?? [],
  )
  const [painRegions, setPainRegions] = useState<BodyRegion[]>(
    initial?.painRegions ?? [],
  )
  const [domsRegions, setDomsRegions] = useState<BodyRegion[]>(
    initial?.domsRegions ?? [],
  )

  function submit() {
    const availableMinutes = Math.min(
      Math.max(minutes, MIN_MINUTES),
      MAX_MINUTES,
    )
    track({ name: 'duration_chosen', minutes: availableMinutes })
    onSubmit({
      id: initial?.id ?? newId(),
      createdAt: initial?.createdAt ?? nowIso(),
      stiffness: levelToScore(stiffness),
      fatigue: levelToScore(fatigue),
      pain: levelToScore(pain),
      painRegions,
      domsRegions,
      redFlags: [...redFlags],
      nextActivity:
        activityKind === 'none'
          ? undefined
          : { kind: activityKind, startsInMinutes: startsIn },
      availableMinutes,
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border p-4">
      <div>
        <h2 className="text-lg font-medium">{t('checkIn.title')}</h2>
        <p className="text-xs text-muted">{t('checkIn.help')}</p>
      </div>

      <LevelSlider
        id="pain"
        label={t('checkIn.pain')}
        value={pain}
        onChange={setPain}
        tone="danger"
      />
      <LevelSlider
        id="fatigue"
        label={t('checkIn.fatigue')}
        value={fatigue}
        onChange={setFatigue}
        tone="warning"
      />
      <LevelSlider
        id="stiffness"
        label={t('checkIn.stiffness')}
        value={stiffness}
        onChange={setStiffness}
        tone="accent"
      />

      <label className="flex flex-col gap-1 text-sm" htmlFor="minutes">
        <span>{t('checkIn.availableMinutes')}</span>
        <NumberInput
          id="minutes"
          min={MIN_MINUTES}
          max={MAX_MINUTES}
          step={5}
          value={minutes}
          onChange={setMinutes}
          className="w-32 rounded border border-field-border bg-surface px-2 py-1 tabular-nums text-foreground"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm" htmlFor="activity">
        <span>{t('checkIn.nextActivity')}</span>
        <Select
          id="activity"
          value={activityKind}
          onChange={(event) =>
            setActivityKind(event.target.value as ActivityKind | 'none')
          }
        >
          <option value="none">—</option>
          {ACTIVITY_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {kind === 'rest'
                ? t('enums.activities.rest')
                : t(
                    sportCatalog.sports.find((sport) => sport.id === kind)
                      ?.nameKey ?? `sports.names.${kind}`,
                  )}
            </option>
          ))}
        </Select>
      </label>

      {activityKind !== 'none' ? (
        <NumberField
          id="startsIn"
          label={t('checkIn.startsIn')}
          value={startsIn}
          min={0}
          max={1440}
          step={30}
          onChange={setStartsIn}
        />
      ) : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">
          {t('checkIn.painRegions')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((region) => (
            <Chip
              key={region}
              label={t(`enums.regions.${region}`)}
              selected={painRegions.includes(region)}
              onToggle={(selected) =>
                setPainRegions((current) => toggle(current, region, selected))
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">
          {t('checkIn.domsRegions')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((region) => (
            <Chip
              key={region}
              label={t(`enums.regions.${region}`)}
              selected={domsRegions.includes(region)}
              onToggle={(selected) =>
                setDomsRegions((current) => toggle(current, region, selected))
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">{t('checkIn.redFlags')}</legend>
        <p className="text-xs text-muted">{t('checkIn.redFlagsHelp')}</p>
        <div className="flex flex-wrap gap-2">
          {RED_FLAGS.map((flag) => (
            <Chip
              key={flag}
              label={t(`enums.redFlags.${flag}`)}
              selected={redFlags.includes(flag)}
              tone="danger"
              onToggle={(selected) =>
                setRedFlags((current) => toggle(current, flag, selected))
              }
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Button variant="primary" onPress={submit}>
          {t('checkIn.submit')}
        </Button>
        {onCancel ? (
          <Button variant="tertiary" size="sm" onPress={onCancel}>
            {t('checkIn.cancel')}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
