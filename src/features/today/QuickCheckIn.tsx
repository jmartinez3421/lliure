import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BatteryIcon,
  BoltIcon,
  GearIcon,
  PlasterIcon,
} from '@/components/ui/icons'
import { baselineCheckIn } from '@/domain/session/checkin'
import {
  QUICK_MOODS,
  moodOf,
  needsDetailedReview,
  quickCheckIn,
  type QuickMood,
} from '@/domain/session/quick-checkin'
import type { DailyCheckIn } from '@/domain/session/types'
import { useFeedback } from '@/hooks/useFeedback'
import { newId } from '@/lib/id'
import { nowIso } from '@/lib/time'
import { CheckInSheet, type CheckInSheetMode } from './CheckInSheet'

type QuickCheckInProps = {
  checkIn?: DailyCheckIn
  history?: DailyCheckIn[]
  availableMinutesDefault: number
  onSubmit: (checkIn: DailyCheckIn) => void
}

const MOOD_ICONS = {
  great: BoltIcon,
  rusty: GearIcon,
  drained: BatteryIcon,
} as const satisfies Record<QuickMood, unknown>

const CHIP = 'chip-key min-h-12 justify-start [&_svg]:size-6 [&_svg]:shrink-0'

/**
 * Check-in de un toque, opcional y sin bloquear la sesión. La molestia pide
 * zona e intensidad, así que abre el formulario en lugar de guardar.
 */
export function QuickCheckIn({
  checkIn,
  history,
  availableMinutesDefault,
  onSubmit,
}: QuickCheckInProps) {
  const { t } = useTranslation()
  const feedback = useFeedback()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<CheckInSheetMode>('detail')
  const detailed = needsDetailedReview(checkIn)
  const selected = checkIn ? moodOf(checkIn) : undefined
  const inPain =
    (checkIn?.pain ?? 0) > 0 || (checkIn?.painRegions.length ?? 0) > 0

  function openSheet(mode: CheckInSheetMode) {
    setSheetMode(mode)
    setSheetOpen(true)
  }

  function choose(mood: QuickMood) {
    if (detailed) {
      openSheet('pain')
      return
    }
    const base = baselineCheckIn({
      id: checkIn?.id ?? newId(),
      createdAt: checkIn?.createdAt ?? nowIso(),
      availableMinutes: checkIn?.availableMinutes ?? availableMinutesDefault,
    })
    feedback({ sound: 'pop', haptic: true })
    onSubmit(
      quickCheckIn(mood, { ...base, nextActivity: checkIn?.nextActivity }),
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <p id="quick-checkin" className="font-display text-xl leading-tight">
        {t('today.checkIn.quick')}
      </p>
      <div
        role="group"
        aria-labelledby="quick-checkin"
        className="grid grid-cols-2 gap-2.5"
      >
        {QUICK_MOODS.map((mood) => {
          const Icon = MOOD_ICONS[mood]
          return (
            <button
              key={mood}
              type="button"
              aria-pressed={selected === mood}
              onClick={() => choose(mood)}
              className={CHIP}
            >
              <Icon />
              {t(`today.checkIn.mood.${mood}`)}
            </button>
          )
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-pressed={inPain}
          onClick={() => openSheet('pain')}
          className={CHIP}
        >
          <PlasterIcon />
          {t('today.checkIn.mood.pain')}
        </button>
      </div>
      <button
        type="button"
        onClick={() => openSheet('detail')}
        className="-mb-2 min-h-11 self-start text-sm font-medium text-muted underline-offset-4 hover:underline"
      >
        {checkIn ? t('today.checkIn.done') : t('today.checkIn.detail')}
      </button>

      <CheckInSheet
        isOpen={sheetOpen}
        mode={sheetMode}
        onClose={() => setSheetOpen(false)}
        checkIn={checkIn}
        history={history}
        availableMinutesDefault={availableMinutesDefault}
        onSubmit={onSubmit}
      />
    </div>
  )
}
