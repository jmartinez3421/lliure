import { Button } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RED_FLAGS, type RedFlagId } from '@/domain/safety/types'
import type { ActivityKind, DailyCheckIn } from '@/domain/session/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'
import { newId } from '@/lib/id'

const ACTIVITY_KINDS: ActivityKind[] = [
  'crossfit',
  'kickboxing',
  'mma',
  'hiking',
  'rest',
  'other',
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
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-20 rounded border border-foreground/20 bg-surface px-2 py-1 text-right text-foreground"
      />
    </label>
  )
}

function Chip({
  label,
  selected,
  onToggle,
}: {
  label: string
  selected: boolean
  onToggle: (selected: boolean) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(!selected)}
      className={[
        'min-h-9 rounded-full border px-3 text-xs transition-colors',
        selected
          ? 'border-accent bg-accent/10 text-accent'
          : 'border-foreground/20 text-foreground/70',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

type CheckInFormProps = {
  availableMinutesDefault: number
  onSubmit: (checkIn: DailyCheckIn) => void
}

export function CheckInForm({
  availableMinutesDefault,
  onSubmit,
}: CheckInFormProps) {
  const { t } = useTranslation()
  const [pain, setPain] = useState(0)
  const [fatigue, setFatigue] = useState(2)
  const [stiffness, setStiffness] = useState(2)
  const [minutes, setMinutes] = useState(availableMinutesDefault)
  const [activityKind, setActivityKind] = useState<ActivityKind | 'none'>(
    'none',
  )
  const [startsIn, setStartsIn] = useState(120)
  const [redFlags, setRedFlags] = useState<RedFlagId[]>([])
  const [painRegions, setPainRegions] = useState<BodyRegion[]>([])
  const [domsRegions, setDomsRegions] = useState<BodyRegion[]>([])

  function submit() {
    onSubmit({
      id: newId(),
      createdAt: new Date().toISOString(),
      stiffness,
      fatigue,
      pain,
      painRegions,
      domsRegions,
      redFlags: [...redFlags],
      nextActivity:
        activityKind === 'none'
          ? undefined
          : { kind: activityKind, startsInMinutes: startsIn },
      availableMinutes: Math.min(Math.max(minutes, MIN_MINUTES), MAX_MINUTES),
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-foreground/10 p-4">
      <div>
        <h2 className="text-lg font-medium">{t('checkIn.title')}</h2>
        <p className="text-xs text-foreground/60">{t('checkIn.help')}</p>
      </div>

      <NumberField
        id="pain"
        label={t('checkIn.pain')}
        value={pain}
        onChange={setPain}
      />
      <NumberField
        id="fatigue"
        label={t('checkIn.fatigue')}
        value={fatigue}
        onChange={setFatigue}
      />
      <NumberField
        id="stiffness"
        label={t('checkIn.stiffness')}
        value={stiffness}
        onChange={setStiffness}
      />
      <NumberField
        id="minutes"
        label={t('checkIn.availableMinutes')}
        value={minutes}
        min={MIN_MINUTES}
        max={MAX_MINUTES}
        step={5}
        onChange={setMinutes}
      />

      <label className="flex flex-col gap-1 text-sm" htmlFor="activity">
        <span>{t('checkIn.nextActivity')}</span>
        <select
          id="activity"
          value={activityKind}
          onChange={(event) =>
            setActivityKind(event.target.value as ActivityKind | 'none')
          }
          className="rounded border border-foreground/20 bg-surface px-2 py-1 text-foreground"
        >
          <option value="none">—</option>
          {ACTIVITY_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {t(`enums.activities.${kind}`)}
            </option>
          ))}
        </select>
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
        <p className="text-xs text-foreground/60">
          {t('checkIn.redFlagsHelp')}
        </p>
        <div className="flex flex-wrap gap-2">
          {RED_FLAGS.map((flag) => (
            <Chip
              key={flag}
              label={t(`enums.redFlags.${flag}`)}
              selected={redFlags.includes(flag)}
              onToggle={(selected) =>
                setRedFlags((current) => toggle(current, flag, selected))
              }
            />
          ))}
        </div>
      </fieldset>

      <Button variant="primary" onPress={submit}>
        {t('checkIn.submit')}
      </Button>
    </div>
  )
}
