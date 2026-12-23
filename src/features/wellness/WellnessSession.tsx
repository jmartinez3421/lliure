import { Button } from '@heroui/react'
import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { PlayPauseButton } from '@/features/player/PlayPauseButton'
import { breathAt } from '@/domain/wellness/breath'
import { BreathHalo } from './BreathHalo'
import { phaseTone } from './phaseTone'
import type { WellnessPlayer } from './useWellnessPlayer'

const clipOf = (id: string) => WOLF_CLIPS.find((clip) => clip.id === id)!
const POSTURE = {
  lotus: clipOf('floki-meditate-lotus'),
  supine: clipOf('floki-rest-supine'),
}
const BREATHE = clipOf('floki-breathe-cycle')

function clockLabel(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

type WellnessSessionProps = {
  player: WellnessPlayer
  title: string
  posture: keyof typeof POSTURE
  /** Texto de la indicación actual, ya en el idioma de la app. */
  cueText?: string
}

/** Práctica en marcha: Floki, el tiempo que queda y casi nada más. */
export function WellnessSession({
  player,
  title,
  posture,
  cueText,
}: WellnessSessionProps) {
  const { t } = useTranslation()
  const [confirming, setConfirming] = useState(false)
  const { practice, run, segment, elapsedMs, elapsedNow } = player
  const timeline = practice?.timeline
  const breath = useCallback(
    () => (timeline ? breathAt(timeline.segments, elapsedNow()) : 0),
    [timeline, elapsedNow],
  )
  if (!practice || !timeline || !run) return null

  const paused = run.status === 'paused'
  const breathing = practice.config.kind === 'breathing'
  const cycles = (timeline.segments.at(-1)?.cycle ?? 0) + 1

  return (
    <div
      className="flex flex-1 flex-col items-center gap-4"
      style={
        {
          '--breath-tone': breathing
            ? phaseTone(segment?.phase)
            : 'var(--wellness-aurora)',
        } as CSSProperties
      }
    >
      <header className="flex w-full items-center justify-between text-sm text-muted">
        <h1 className="font-medium">{title}</h1>
        <span className="tabular-nums">
          <span className="sr-only">{t('calm.left')}</span>
          <span>{clockLabel(timeline.totalMs - elapsedMs)}</span>
        </span>
      </header>
      <div className="h-1 w-full overflow-hidden rounded-full bg-surface-secondary">
        <div
          className="h-full rounded-full bg-(--breath-tone)"
          style={{ width: `${(elapsedMs / timeline.totalMs) * 100}%` }}
        />
      </div>

      <div className="relative flex w-full flex-1 items-center justify-center">
        <div className="absolute">
          <BreathHalo
            phase={segment?.phase}
            durationMs={segment?.durationMs ?? 0}
            active={!paused}
          />
        </div>
        <WolfAnimation
          clip={breathing ? BREATHE : POSTURE[posture]}
          progressAt={breathing ? breath : undefined}
          paused={paused}
          className="relative w-full max-w-80"
        />
      </div>

      <div className="flex min-h-28 w-full max-w-sm flex-col items-center justify-center text-center">
        {breathing ? (
          <>
            <p className="text-3xl font-semibold text-(--breath-tone)">
              {segment?.phase ? t(`breathing.phases.${segment.phase}`) : ''}
            </p>
            <p className="mt-1 text-sm tabular-nums text-muted">
              {t('breathing.session.cycle', {
                current: (segment?.cycle ?? 0) + 1,
                total: cycles,
              })}
            </p>
          </>
        ) : (
          <div aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {cueText ? (
                <motion.p
                  key={cueText}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  className="text-lg leading-snug"
                >
                  {cueText}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        )}
      </div>

      <PlayPauseButton
        isPaused={paused}
        onPlay={player.resume}
        onPause={player.pause}
      />
      <Button variant="ghost" onPress={() => setConfirming(true)}>
        {t('player.finish')}
      </Button>
      {breathing ? (
        <p className="text-center text-xs text-muted">
          {t('breathing.session.stopHint')}
        </p>
      ) : null}

      <ConfirmActionDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        status="warning"
        title={t('calm.stopTitle')}
        message={t('calm.stopMessage')}
        confirmLabel={t('breathing.session.abortYes')}
        cancelLabel={t('breathing.session.abortNo')}
        onConfirm={player.stop}
      />
    </div>
  )
}
