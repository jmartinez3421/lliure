import { Button } from '@heroui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { BodyMap, RegionLevels } from '@/components/ui/BodyMap'
import { NumberInput } from '@/components/ui/NumberInput'
import { Select } from '@/components/ui/Select'
import { activeRestrictions } from '@/domain/profile/restrictions'
import type { Restriction } from '@/domain/profile/types'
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

const MIN_MINUTES = 5
const MAX_MINUTES = 90

function toggle<T>(list: T[], value: T, enabled: boolean): T[] {
  if (enabled) return list.includes(value) ? list : [...list, value]
  return list.filter((item) => item !== value)
}

function toggleRegion(
  list: BodyRegion[],
  region: BodyRegion,
  enabled: boolean,
): BodyRegion[] {
  return toggle(list, region, enabled)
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
  /** Modo de 20 s: solo lo esencial; el resto se despliega. */
  compact?: boolean
}

export function CheckInForm({
  availableMinutesDefault,
  initial,
  onSubmit,
  onCancel,
  compact = false,
}: CheckInFormProps) {
  const { t } = useTranslation()
  const track = useAnalytics()
  const repositories = useRepositoriesOrNull()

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
  const [energy, setEnergy] = useState(initial?.energy ?? 3)
  const [recovery, setRecovery] = useState(initial?.recovery ?? 3)
  const [stiffnessByRegion, setStiffnessByRegion] = useState<
    Partial<Record<BodyRegion, number>>
  >(initial?.stiffnessByRegion ?? {})
  const [sorenessByRegion, setSorenessByRegion] = useState<
    Partial<Record<BodyRegion, number>>
  >(initial?.sorenessByRegion ?? {})
  const [showDetails, setShowDetails] = useState(false)
  const [preferNotToAnswer, setPreferNotToAnswer] = useState(false)
  const [active, setActive] = useState<Restriction[]>([])

  useEffect(() => {
    if (!repositories) return
    let mounted = true
    repositories.restrictions
      .list()
      .then((list) => {
        if (mounted) setActive(activeRestrictions(list, new Date()))
      })
      .catch(() => undefined)
    return () => {
      mounted = false
    }
  }, [repositories])

  function submit() {
    const availableMinutes = Math.min(
      Math.max(minutes, MIN_MINUTES),
      MAX_MINUTES,
    )
    track({ name: 'duration_chosen', minutes: availableMinutes })
    const extended = !preferNotToAnswer
    const soreness = extended ? sorenessByRegion : {}
    onSubmit({
      id: initial?.id ?? newId(),
      createdAt: initial?.createdAt ?? nowIso(),
      stiffness: levelToScore(stiffness),
      fatigue: levelToScore(fatigue),
      pain: levelToScore(pain),
      painRegions,
      domsRegions: Object.keys(soreness) as BodyRegion[],
      redFlags: [...redFlags],
      nextActivity:
        activityKind === 'none'
          ? undefined
          : { kind: activityKind, startsInMinutes: startsIn },
      availableMinutes,
      energy: extended ? energy : undefined,
      recovery: extended ? recovery : undefined,
      stiffnessByRegion:
        extended && Object.keys(stiffnessByRegion).length > 0
          ? stiffnessByRegion
          : undefined,
      sorenessByRegion:
        extended && Object.keys(soreness).length > 0 ? soreness : undefined,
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

      {!compact || showDetails ? (
        <BodyMap
          label={t('checkIn.painRegions')}
          selected={painRegions}
          onToggle={(region, selected) =>
            setPainRegions((current) => toggleRegion(current, region, selected))
          }
          tone="danger"
        />
      ) : null}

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

      {active.length > 0 ? (
        <div className="rounded-md bg-surface-secondary p-2 text-xs text-muted">
          <p className="font-medium text-foreground">
            {t('checkIn.activeRestrictions')}
          </p>
          <ul className="mt-1 flex flex-wrap gap-1">
            {active.map((restriction) => (
              <li key={restriction.id}>
                {t(`enums.regions.${restriction.region}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {preferNotToAnswer ? (
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span>{t('checkIn.preferNotToAnswer')}</span>
          <button
            type="button"
            className="text-accent"
            onClick={() => {
              setPreferNotToAnswer(false)
              setShowDetails(true)
            }}
          >
            {t('checkIn.moreDetails')}
          </button>
        </div>
      ) : showDetails ? (
        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <LevelSlider
            id="energy"
            label={t('checkIn.energy')}
            value={energy}
            onChange={setEnergy}
            tone="accent"
          />
          <LevelSlider
            id="recovery"
            label={t('checkIn.recovery')}
            value={recovery}
            onChange={setRecovery}
            tone="accent"
          />
          <RegionLevels
            id="stiffness-region"
            label={t('checkIn.stiffnessByRegion')}
            value={stiffnessByRegion}
            onChange={setStiffnessByRegion}
          />
          <RegionLevels
            id="soreness-region"
            label={t('checkIn.sorenessByRegion')}
            value={sorenessByRegion}
            onChange={setSorenessByRegion}
          />
          <button
            type="button"
            className="self-start text-xs text-muted underline"
            onClick={() => {
              setPreferNotToAnswer(true)
              setShowDetails(false)
            }}
          >
            {t('checkIn.preferNotToAnswer')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="self-start text-sm text-accent"
          onClick={() => setShowDetails(true)}
        >
          {t('checkIn.moreDetails')}
        </button>
      )}

      <p className="text-xs text-muted">{t('checkIn.usedForRecommendation')}</p>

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
