import { Button, Card } from '@heroui/react'
import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { TactileButton } from '@/components/gamification/TactileButton'
import { ExerciseDemo } from '@/components/mascot/ExerciseDemo'
import { FlokiIdle } from '@/components/mascot/FlokiIdle'
import { pageVariants } from '@/components/motion/variants'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import type { RoutineItem } from '@/domain/routine/types'
import type { PlayerPlan } from '@/domain/session/player'
import type { SkippedReason } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize, localizeList } from '@/domain/shared/localized'
import { formatPrescription } from '@/lib/prescription'
import { PlayerControls } from './PlayerControls'
import { PlayerTimer } from './PlayerTimer'
import { Celebration } from '@/features/gamification/Celebration'
import { SessionSummary } from './SessionSummary'
import { usePlayer } from './usePlayer'

const SKIP_REASONS: SkippedReason[] = [
  'pain',
  'too-hard',
  'time',
  'equipment',
  'other',
]

function CloseIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function PlayerPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const player = usePlayer()
  const { byId } = useExerciseCatalog()
  const startedRef = useRef(false)
  const [confirmingAbandon, setConfirmingAbandon] = useState(false)
  const [settled, setSettled] = useState(false)
  const [skipPrompt, setSkipPrompt] = useState(false)
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    const plan = (location.state as { plan?: PlayerPlan } | null)?.plan
    if (plan) {
      if (plan.items.some((item) => item.kind === 'exercise')) {
        player.start(plan)
      }
    }
    // «Sin sesión» solo se dice cuando ya se sabe: si no, parpadea al entrar.
    void Promise.resolve(plan ? undefined : player.restore()).then(() =>
      setSettled(true),
    )
  }, [location.state, player])

  const { state, currentItem, currentStep } = player
  const currentExercise =
    currentItem && currentItem.kind === 'exercise'
      ? byId.get(currentItem.exerciseId)
      : undefined
  const currentDemo =
    currentExercise ??
    (currentItem?.kind === 'label' ? currentItem.demo : undefined)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const instructions = currentExercise
    ? localizeList(currentExercise.instructions, locale)
    : []
  const showAllInstructions = currentExercise
    ? expandedId === currentExercise.id
    : false
  // Una sola pista a la vista; el resto, a un toque.
  // La nota del día (contraer y soltar) va antes que la pista general.
  const note =
    currentItem?.kind === 'exercise' && currentItem.note
      ? localize(currentItem.note, locale)
      : undefined
  const cue = currentExercise
    ? (note ?? localizeList(currentExercise.cues, locale)[0] ?? instructions[0])
    : undefined
  const itemDescription = currentExercise
    ? localize(currentExercise.summary, locale)
    : currentItem && currentItem.kind === 'label' && currentItem.note
      ? localize(currentItem.note, locale)
      : ''
  const running = state.status === 'running' || state.status === 'paused'
  const isPaused = state.status === 'paused'
  const progressPercent =
    player.progress.total > 0
      ? (player.progress.index / player.progress.total) * 100
      : 0
  const contentKey =
    state.status === 'running' || state.status === 'paused'
      ? String(state.stepIndex)
      : state.status
  const planTitleKey = player.plan?.titleKey
  const planTitle =
    planTitleKey && i18n.exists(planTitleKey)
      ? t(planTitleKey)
      : t('player.title')
  const nextStep =
    state.status === 'running' || state.status === 'paused'
      ? player.steps[state.stepIndex + 1]
      : undefined
  const nextItem = nextStep ? player.plan?.items[nextStep.itemIndex] : undefined
  const nextDemo =
    nextItem?.kind === 'exercise'
      ? byId.get(nextItem.exerciseId)
      : nextItem?.demo
  const nextName = nextStep
    ? itemName(player.plan?.items[nextStep.itemIndex])
    : ''
  function goToday() {
    player.reset()
    void navigate('/')
  }

  function confirmAbandon() {
    player.abandon()
    void navigate('/')
  }

  function handleSkip() {
    // El motivo solo se pide al saltar un ejercicio (no un descanso).
    if (currentStep?.isRest) {
      player.skip()
      return
    }
    setSkipPrompt(true)
  }

  function chooseSkipReason(reason?: SkippedReason) {
    setSkipPrompt(false)
    player.skip(reason)
  }

  function itemName(item: RoutineItem | undefined): string {
    if (!item) return ''
    if (item.kind === 'label') return localize(item.label, locale)
    const exercise = byId.get(item.exerciseId)
    return exercise
      ? localize(exercise.name, locale)
      : t('customExercises.unavailable')
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="show"
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 p-4 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1rem)',
        // Entrenando, ese hueco lo pone la barra de controles anclada abajo.
        paddingBottom: running ? 0 : 'calc(var(--app-safe-bottom) + 1rem)',
      }}
    >
      {state.status === 'idle' && settled ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <FlokiIdle className="w-48" />
          <p className="text-lg font-medium">{t('player.noSession')}</p>
          <TactileButton variant="primary" className="w-full" onPress={goToday}>
            {t('player.goToday')}
          </TactileButton>
        </div>
      ) : null}

      {running && currentItem ? (
        <>
          <header className="-my-2 flex items-center gap-2 text-base">
            <Button
              isIconOnly
              variant="ghost"
              className="-ml-2 size-11 shrink-0 text-danger"
              aria-label={t('player.abandon')}
              onPress={() => setConfirmingAbandon(true)}
            >
              <CloseIcon />
            </Button>
            <span className="min-w-0 flex-1 truncate font-semibold text-muted">
              {planTitle}
            </span>
            <span className="shrink-0 font-display tabular-nums">
              {t('player.progress', {
                current: player.progress.index,
                total: player.progress.total,
              })}
            </span>
          </header>

          <div className="h-4 w-full overflow-hidden rounded-full bg-surface-tertiary">
            <div
              className="tone-mint h-full rounded-full bg-tone transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <motion.div
            key={contentKey}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
          >
            {currentStep?.isRest ? (
              <div className="tone-glacier block-tone flex w-full flex-col items-center gap-2 p-4">
                <p className="font-display text-2xl">{t('player.rest')}</p>
                <PlayerTimer
                  remainingMs={player.currentRemainingMs}
                  durationMs={player.currentDurationMs}
                  size={112}
                  onTone
                />
                {nextName ? (
                  <p className="text-lg font-semibold">
                    {t('player.nextUp', { name: nextName })}
                  </p>
                ) : null}
                {nextDemo ? (
                  <div className="rounded-3xl bg-surface text-foreground [--surface-tertiary:var(--border)]">
                    <ExerciseDemo
                      exercise={nextDemo}
                      side={nextStep?.side}
                      paused={isPaused}
                      className="h-32"
                    />
                  </div>
                ) : null}
                <Button variant="primary" onPress={() => player.skip()}>
                  {t('player.skipRest')}
                </Button>
              </div>
            ) : (
              <>
                <h1 className="text-[1.625rem] leading-[1.1] tracking-tight text-balance">
                  {itemName(currentItem)}
                </h1>

                {currentItem.kind === 'exercise' ? (
                  <span className="flex flex-wrap items-center justify-center gap-1.5">
                    {currentStep?.side ? (
                      <span className="tone-amber rounded-xl bg-tone px-3 py-1 font-display text-sm text-tone-ink">
                        {t(`player.side.${currentStep.side}`)}
                      </span>
                    ) : null}
                    {typeof currentStep?.setIndex === 'number' ? (
                      <span className="rounded-xl bg-surface-tertiary px-3 py-1 font-display text-sm tabular-nums">
                        {t('player.set', {
                          current: currentStep.setIndex + 1,
                          total: currentItem.prescription.sets,
                        })}
                      </span>
                    ) : null}
                    <span className="rounded-xl bg-accent-soft px-3 py-1 font-display text-base text-accent tabular-nums">
                      {formatPrescription(currentItem.prescription, t)}
                    </span>
                  </span>
                ) : null}

                {currentDemo ? (
                  <ExerciseDemo
                    exercise={currentDemo}
                    side={currentStep?.side}
                    paused={isPaused}
                    className="h-[clamp(9.75rem,100dvh-39rem,16rem)]"
                  />
                ) : null}

                <div className="flex w-full max-w-sm items-center justify-center gap-3 text-left">
                  <PlayerTimer
                    remainingMs={player.currentRemainingMs}
                    durationMs={player.currentDurationMs}
                    size={96}
                  />
                  {cue ? (
                    <div className="flex-1">
                      <FlokiBubble>{cue}</FlokiBubble>
                    </div>
                  ) : null}
                </div>

                {itemDescription && !currentExercise ? (
                  <p className="max-w-sm text-sm text-muted">
                    {itemDescription}
                  </p>
                ) : null}

                {instructions.length > 0 ? (
                  <div className="max-w-sm text-left">
                    {showAllInstructions ? (
                      <>
                        <p className="mb-2 text-sm text-muted">
                          {itemDescription}
                        </p>
                        <ol className="list-decimal space-y-1.5 pl-5 text-base">
                          {instructions.map((step) => (
                            <motion.li
                              key={step}
                              initial={{ opacity: 0, x: -4 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.18, ease: 'easeOut' }}
                            >
                              {step}
                            </motion.li>
                          ))}
                        </ol>
                      </>
                    ) : null}
                    <button
                      type="button"
                      aria-expanded={showAllInstructions}
                      className="min-h-11 w-full font-display text-base text-accent"
                      onClick={() =>
                        setExpandedId(
                          showAllInstructions
                            ? null
                            : (currentExercise?.id ?? null),
                        )
                      }
                    >
                      {showAllInstructions
                        ? t('player.showLess')
                        : t('player.showMore')}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </motion.div>

          <div
            className="sticky bottom-0 z-10 -mx-4 bg-background px-4 pt-3"
            style={{ paddingBottom: 'calc(var(--app-safe-bottom) + 0.75rem)' }}
          >
            {skipPrompt ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <Card>
                  <Card.Content>
                    <p className="font-display text-xl">
                      {t('player.skipReason.title')}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {SKIP_REASONS.map((reason) => (
                        <Button
                          key={reason}
                          size="sm"
                          variant="secondary"
                          onPress={() => chooseSkipReason(reason)}
                        >
                          {t(`player.skipReason.${reason}`)}
                        </Button>
                      ))}
                      <Button
                        size="sm"
                        variant="tertiary"
                        onPress={() => chooseSkipReason()}
                      >
                        {t('player.skipReason.none')}
                      </Button>
                    </div>
                  </Card.Content>
                </Card>
              </motion.div>
            ) : (
              <PlayerControls
                isPaused={isPaused}
                canPrevious={player.canGoPrevious}
                canSubstitute={Boolean(currentExercise?.regressions[0])}
                onPlay={player.play}
                onPause={player.pause}
                onPrevious={player.previous}
                onSkip={handleSkip}
                onSubstitute={player.substitute}
                onFinish={player.complete}
              />
            )}
          </div>
        </>
      ) : null}

      {state.status === 'completed' ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="flex flex-1 flex-col gap-4"
        >
          <h1 className="text-center text-3xl">{t('player.completed')}</h1>
          {player.lastLog ? (
            <Celebration practice={{ kind: 'movement', log: player.lastLog }} />
          ) : null}
          <SessionSummary onSave={player.savePostRatings} onDone={goToday} />
        </motion.div>
      ) : null}

      {state.status === 'abandoned' ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
        >
          <FlokiIdle className="w-48" />
          <p className="text-lg font-medium">{t('player.abandoned')}</p>
          <TactileButton variant="primary" className="w-full" onPress={goToday}>
            {t('player.goToday')}
          </TactileButton>
        </motion.div>
      ) : null}

      <ConfirmActionDialog
        isOpen={confirmingAbandon}
        onOpenChange={setConfirmingAbandon}
        status="warning"
        title={t('player.abandonConfirm')}
        message={t('player.abandonWarning')}
        confirmLabel={t('player.abandonYes')}
        cancelLabel={t('player.abandonNo')}
        onConfirm={confirmAbandon}
      />
    </motion.div>
  )
}
