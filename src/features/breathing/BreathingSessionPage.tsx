import { Button, Card } from '@heroui/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { motion } from 'framer-motion'
import { pageVariants } from '@/components/motion/variants'
import type { BreathingPlan } from '@/domain/breathing/types'
import { PlayerControls } from '@/features/player/PlayerControls'
import { PlayerTimer } from '@/features/player/PlayerTimer'
import { BreathingOrb } from './BreathingOrb'
import { phaseTone } from './phaseTone'
import { useBreathingPlayer } from './useBreathingPlayer'

/**
 * Sesión de respiración a pantalla completa. Reutiliza los controles y el
 * temporizador del player de sesiones; la fase actual se muestra de forma clara.
 */
export function BreathingSessionPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const player = useBreathingPlayer()
  const startedRef = useRef(false)
  const [confirmingAbandon, setConfirmingAbandon] = useState(false)
  const [showOrb, setShowOrb] = useState(true)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    const plan = (location.state as { plan?: BreathingPlan } | null)?.plan
    if (plan) {
      player.start(plan)
    } else {
      // Restaurar una respiración activa tras cierre/background.
      void player.restore()
    }
  }, [location.state, player])

  const { state, plan, currentStep } = player
  const running = state.status === 'running' || state.status === 'paused'
  const isPaused = state.status === 'paused'
  const progressPercent =
    player.progress.total > 0
      ? (player.progress.index / player.progress.total) * 100
      : 0
  const tone = phaseTone(currentStep?.phase)

  function goBack() {
    player.reset()
    void navigate('/breathe')
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="show"
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 p-4 text-foreground"
      style={
        {
          paddingTop: 'calc(var(--app-safe-top) + 1rem)',
          paddingBottom: 'calc(var(--app-safe-bottom) + 1rem)',
          '--breath-tone': tone,
        } as CSSProperties
      }
    >
      {state.status === 'idle' && !plan ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-muted">
            {t('breathing.session.noSession')}
          </p>
          <Button variant="primary" onPress={goBack}>
            {t('breathing.session.back')}
          </Button>
        </div>
      ) : null}

      {running && plan ? (
        <>
          <header className="flex items-center justify-between text-xs text-muted">
            <span>
              {plan.presetNameKey
                ? t(plan.presetNameKey)
                : (plan.presetName ?? t('breathing.presets.custom.name'))}
            </span>
            {currentStep ? (
              <span className="tabular-nums">
                {t('breathing.session.cycle', {
                  current: currentStep.cycle + 1,
                  total: plan.cycles,
                })}
              </span>
            ) : null}
          </header>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
            <div
              className="h-full rounded-full transition-[width,background-color] duration-300"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: 'var(--breath-tone)',
              }}
            />
          </div>

          <div className="relative flex flex-1 flex-col items-center justify-center gap-5 text-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/4 h-56 w-56 rounded-full opacity-40 blur-3xl transition-colors duration-700"
              style={{
                backgroundColor:
                  'color-mix(in oklab, var(--breath-tone) 45%, transparent)',
              }}
            />

            <span
              className="relative rounded-full px-3 py-1 text-sm transition-colors duration-500"
              style={{
                color: 'var(--breath-tone)',
                backgroundColor:
                  'color-mix(in oklab, var(--breath-tone) 16%, transparent)',
              }}
            >
              {currentStep
                ? t(`breathing.phases.${currentStep.phase}`)
                : t('breathing.session.ready')}
            </span>

            <div className="relative flex items-center justify-center">
              {showOrb ? (
                <BreathingOrb
                  phase={currentStep?.phase}
                  durationMs={player.durationMs}
                  active={!isPaused}
                />
              ) : null}
              <div className={showOrb ? 'absolute' : undefined}>
                <PlayerTimer
                  remainingMs={player.remainingMs}
                  durationMs={player.durationMs}
                />
              </div>
            </div>

            <p className="text-sm text-muted">
              {t('breathing.session.elapsed', {
                count: Math.max(0, Math.round(player.elapsedMs / 1000)),
              })}
            </p>

            <button
              type="button"
              className="text-xs text-muted underline"
              onClick={() => setShowOrb((current) => !current)}
            >
              {showOrb
                ? t('breathing.session.hideAnimation')
                : t('breathing.session.showAnimation')}
            </button>

            <p className="max-w-xs text-xs text-muted">
              {t('breathing.session.stopHint')}
            </p>
          </div>

          {confirmingAbandon ? (
            <Card>
              <Card.Content>
                <p className="text-sm">{t('breathing.session.abortConfirm')}</p>
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="danger"
                    onPress={() => {
                      player.abandon()
                      goBack()
                    }}
                  >
                    {t('breathing.session.abortYes')}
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
              canPrevious={false}
              onPlay={player.play}
              onPause={player.pause}
              onPrevious={() => undefined}
              onSkip={player.skip}
              onFinish={player.complete}
              onAbandon={() => setConfirmingAbandon(true)}
            />
          )}
        </>
      ) : null}

      {state.status === 'completed' ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
        >
          <h1 className="text-2xl font-semibold">
            {t('breathing.session.completed')}
          </h1>
          <p className="text-sm text-muted">
            {t('breathing.minutes', { count: player.lastLog?.minutes ?? 0 })} ·{' '}
            {t('breathing.session.cyclesDone', {
              count: player.lastLog?.cyclesCompleted ?? 0,
            })}
          </p>
          <Button variant="primary" onPress={goBack}>
            {t('breathing.session.back')}
          </Button>
        </motion.div>
      ) : null}

      {state.status === 'abandoned' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-muted">{t('breathing.session.partial')}</p>
          <Button variant="primary" onPress={goBack}>
            {t('breathing.session.back')}
          </Button>
        </div>
      ) : null}
    </motion.div>
  )
}
