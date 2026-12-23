import { Button } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ProgressTrack } from '@/components/gamification/ProgressTrack'
import { TactileButton } from '@/components/gamification/TactileButton'
import { GoalIcon } from '@/components/ui/GoalIcon'
import { PlayIcon } from '@/components/ui/icons'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { goalTone, toneClass } from '@/components/ui/tones'
import { programs, routines } from '@/content'
import {
  isProgramEligible,
  programNextStep,
  programProgress,
  programSessionsDone,
  programTotalSessions,
  suggestProgramProgression,
} from '@/domain/program'
import type { ProgramEnrollment, TrainingProgram } from '@/domain/program/types'
import type { SessionLog } from '@/domain/session/types'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useStartSession } from '@/features/player/startSession'
import { useProfile } from '@/hooks/useProfile'
import { usePrograms } from './usePrograms'

type ActiveProgramCardProps = {
  program: TrainingProgram
  enrollment: ProgramEnrollment
  sessions: SessionLog[]
  onStart: (routineId: string | undefined) => void
  onPause: () => void
  onResume: () => void
  onLeave: () => void
  locale: SupportedLocale
}

function ActiveProgramCard({
  program,
  enrollment,
  sessions,
  onStart,
  onPause,
  onResume,
  onLeave,
  locale,
}: ActiveProgramCardProps) {
  const { t } = useTranslation()
  const done = programSessionsDone(enrollment, sessions, program)
  const progress = programProgress(program, done)
  const step = programNextStep(program, progress)
  const progression = suggestProgramProgression(program, done)
  const total = programTotalSessions(program)
  const routine = step.routineId
    ? routines.find((item) => item.id === step.routineId)
    : undefined
  const paused = Boolean(enrollment.pausedAt)

  return (
    <section
      className={`${toneClass(goalTone(program.goal))} block-tone flex flex-col gap-4 p-4`}
    >
      <div>
        <p className="font-display text-sm">
          {t('programs.active')} ·{' '}
          {t('programs.week', {
            current: progress.week,
            total: program.durationWeeks,
          })}
        </p>
        <h2 className="text-2xl leading-tight">
          {localize(program.title, locale)}
        </h2>
      </div>
      <div className="flex flex-col gap-1.5">
        <ProgressTrack
          label={t('programs.sessions')}
          current={done}
          target={total}
          onTone
        />
        <p className="text-sm font-semibold tabular-nums">
          {t('programs.done', { done, total })}
        </p>
      </div>
      <div className="text-[15px] leading-snug">
        <p className="font-semibold">
          {t(progress.block?.focusKey ?? 'programs.focus.maintenance')}
        </p>
        <p>
          {t('programs.nextStep')}:{' '}
          {routine ? localize(routine.name, locale) : '—'}
        </p>
        <p>{t(step.reasonKey)}</p>
        {progression ? <p>{t(progression.reasonKey)}</p> : null}
      </div>
      <TactileButton
        variant="primary"
        className="w-full"
        isDisabled={!routine || paused}
        onPress={() => onStart(step.routineId)}
      >
        <PlayIcon />
        {t('programs.startNext')}
      </TactileButton>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onPress={paused ? onResume : onPause}>
          {paused ? t('programs.resume') : t('programs.pause')}
        </Button>
        <Button variant="secondary" onPress={onLeave}>
          {t('programs.leave')}
        </Button>
      </div>
      <p className="text-sm">{t('programs.leaveHint')}</p>
    </section>
  )
}

export function ProgramsPanel() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { profile, loaded: profileLoaded } = useProfile()
  const startSession = useStartSession()
  const { enrollment, sessions, loaded, start, pause, resume, leave } =
    usePrograms()

  if (!loaded || !profileLoaded) return <PageSkeleton />

  const enrolledProgram = enrollment
    ? programs.find((program) => program.id === enrollment.programId)
    : undefined

  const eligible = profile
    ? programs.filter((program) => isProgramEligible(program, profile))
    : programs

  const others = eligible.filter(
    (program) => program.id !== enrolledProgram?.id,
  )

  function startRoutine(routineId: string | undefined) {
    if (!routineId) return
    const routine = routines.find((item) => item.id === routineId)
    if (!routine) return
    startSession({
      templateId: routine.id,
      titleKey: routine.name.es,
      items: routine.items,
    })
  }

  return (
    <div className="flex flex-col gap-5">
      {enrollment && enrolledProgram ? (
        <ActiveProgramCard
          program={enrolledProgram}
          enrollment={enrollment}
          sessions={sessions}
          onStart={startRoutine}
          onPause={pause}
          onResume={resume}
          onLeave={() => void leave()}
          locale={locale}
        />
      ) : null}

      <section className="flex flex-col gap-3">
        <SectionHeading>{t('programs.available')}</SectionHeading>
        {others.length === 0 ? (
          <EmptyState message={t('programs.empty')} />
        ) : (
          <ul className="flex flex-col gap-4">
            {others.map((program) => (
              <li
                key={program.id}
                className={`${toneClass(goalTone(program.goal))} block-tone relative flex flex-col items-start gap-3 overflow-hidden p-4`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 -bottom-6 opacity-15 [&_svg]:size-32"
                >
                  <GoalIcon goal={program.goal} />
                </span>
                <div className="relative">
                  <p className="font-display text-sm">
                    {t('programs.meta', {
                      weeks: program.durationWeeks,
                      perWeek: program.sessionsPerWeek,
                    })}
                  </p>
                  <h3 className="text-xl leading-tight">
                    {localize(program.title, locale)}
                  </h3>
                  <p className="mt-1 pr-14 text-[15px] leading-snug">
                    {localize(program.summary, locale)}
                  </p>
                </div>
                {/* Con un programa en marcha no se ofrece empezar otro. */}
                {enrollment ? null : (
                  <Button
                    variant="primary"
                    className="relative"
                    onPress={() =>
                      void start(program.id, profile?.trainingDays ?? [])
                    }
                  >
                    {t('programs.start')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
