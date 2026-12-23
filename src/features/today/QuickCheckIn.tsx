import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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

const chipClass = (selected: boolean) =>
  [
    'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors',
    selected
      ? 'border-accent bg-accent-soft text-accent'
      : 'border-field-border text-foreground',
  ].join(' ')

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
      <p id="quick-checkin" className="text-sm font-medium">
        {t('today.checkIn.quick')}
      </p>
      <div
        role="group"
        aria-labelledby="quick-checkin"
        className="flex flex-wrap gap-2"
      >
        {QUICK_MOODS.map((mood) => (
          <button
            key={mood}
            type="button"
            aria-pressed={selected === mood}
            onClick={() => choose(mood)}
            className={chipClass(selected === mood)}
          >
            {t(`today.checkIn.mood.${mood}`)}
          </button>
        ))}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-pressed={inPain}
          onClick={() => openSheet('pain')}
          className={chipClass(inPain)}
        >
          {t('today.checkIn.mood.pain')}
        </button>
      </div>
      <button
        type="button"
        onClick={() => openSheet('detail')}
        className="min-h-11 self-start text-sm text-muted underline-offset-4 hover:underline"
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
