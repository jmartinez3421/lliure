import { Button, Card } from '@heroui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { exercisesById } from '@/content'
import type { Prescription } from '@/domain/exercise/types'
import type { RoutineItem } from '@/domain/routine/types'
import type { PlayerPlan } from '@/domain/session/player'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { PlayerControls } from './PlayerControls'
import { PlayerTimer } from './PlayerTimer'
import { SessionSummary } from './SessionSummary'
import { usePlayer } from './usePlayer'

function formatPrescription(
  prescription: Prescription,
  perSideLabel: string,
  unit: string,
): string {
  const base = `${prescription.sets} × ${prescription.value} ${unit}`
  return prescription.perSide ? `${base} (${perSideLabel})` : base
}

export function PlayerPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const player = usePlayer()
  const startedRef = useRef(false)
  const [confirmingAbandon, setConfirmingAbandon] = useState(false)
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    const plan = (location.state as { plan?: PlayerPlan } | null)?.plan
    if (plan) {
      player.start(plan)
    } else {
      void player.restore()
    }
  }, [location.state, player])

  const { state, currentItem, currentStep } = player
  const running = state.status === 'running' || state.status === 'paused'
  const isPaused = state.status === 'paused'

  function goToday() {
    player.reset()
    void navigate('/today')
  }

  function confirmAbandon() {
    player.abandon()
    void navigate('/today')
  }

  function itemName(item: RoutineItem | undefined): string {
    if (!item) return ''
    if (item.kind === 'label') return localize(item.label, locale)
    const exercise = exercisesById.get(item.exerciseId)
    return exercise ? localize(exercise.name, locale) : item.exerciseId
  }

  return (
    <div
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 bg-background p-4 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1rem)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 1rem)',
      }}
    >
      {state.status === 'idle' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-foreground/60">{t('player.noSession')}</p>
          <Button variant="primary" onPress={goToday}>
            {t('player.goToday')}
          </Button>
        </div>
      ) : null}

      {running && currentItem ? (
        <>
          <header className="flex items-center justify-between text-xs text-foreground/60">
            <span>
              {player.plan?.titleKey
                ? t(player.plan.titleKey)
                : t('player.title')}
            </span>
            <span>
              {t('player.progress', {
                current: player.progress.index,
                total: player.progress.total,
              })}
            </span>
          </header>

          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            {currentStep?.side ? (
              <span className="rounded-full bg-accent/10 px-3 py-1 text-sm text-accent">
                {t(`player.side.${currentStep.side}`)}
              </span>
            ) : null}
            <h1 className="text-2xl font-semibold">{itemName(currentItem)}</h1>
            {currentItem.kind === 'exercise' ? (
              <p className="text-sm text-foreground/60">
                {formatPrescription(
                  currentItem.prescription,
                  t('recommendation.perSide'),
                  t(`units.${currentItem.prescription.unit}`),
                )}
              </p>
            ) : null}
            <PlayerTimer
              remainingMs={player.currentRemainingMs}
              durationMs={player.currentDurationMs}
            />
          </div>

          {confirmingAbandon ? (
            <Card>
              <Card.Content>
                <p className="text-sm">{t('player.abandonConfirm')}</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" onPress={confirmAbandon}>
                    {t('player.abandonYes')}
                  </Button>
                  <Button
                    variant="tertiary"
                    onPress={() => setConfirmingAbandon(false)}
                  >
                    {t('player.abandonNo')}
                  </Button>
                </div>
              </Card.Content>
            </Card>
          ) : (
            <PlayerControls
              isPaused={isPaused}
              canSubstitute={player.canSubstitute}
              onPlay={player.play}
              onPause={player.pause}
              onSkip={player.skip}
              onSubstitute={player.substitute}
              onFinish={player.complete}
              onAbandon={() => setConfirmingAbandon(true)}
            />
          )}
        </>
      ) : null}

      {state.status === 'completed' ? (
        <div className="flex flex-1 flex-col gap-4">
          <h1 className="text-xl font-semibold">{t('player.completed')}</h1>
          <SessionSummary onSave={player.savePostRatings} onDone={goToday} />
        </div>
      ) : null}

      {state.status === 'abandoned' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-foreground/60">{t('player.abandoned')}</p>
          <Button variant="primary" onPress={goToday}>
            {t('player.goToday')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
