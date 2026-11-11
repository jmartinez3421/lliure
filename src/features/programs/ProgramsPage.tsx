import { Button, Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { ProgressRing } from '@/components/charts/ProgressRing'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { PageSkeleton } from '@/components/ui/Skeleton'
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
    <Card className="bg-gradient-surface">
      <Card.Header>
        <SectionTitle>{localize(program.title, locale)}</SectionTitle>
        <Card.Description>
          {t('programs.week', {
            current: progress.week,
            total: program.durationWeeks,
          })}
        </Card.Description>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <ProgressRing
            value={done}
            max={Math.max(total, 1)}
            centerLabel={`${done}/${total}`}
            caption={t('programs.sessions')}
            ariaLabel={`${t('programs.sessions')}: ${done} / ${total}`}
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">
              {t(progress.block?.focusKey ?? 'programs.focus.maintenance')}
            </p>
            <p className="text-xs text-muted">
              {t('programs.nextStep')}:{' '}
              {routine ? localize(routine.name, locale) : '—'}
            </p>
            <p className="text-xs text-muted">{t(step.reasonKey)}</p>
            {progression ? (
              <p className="text-xs text-muted">{t(progression.reasonKey)}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            isDisabled={!routine || paused}
            onPress={() => onStart(step.routineId)}
          >
            {t('programs.startNext')}
          </Button>
          {paused ? (
            <Button variant="secondary" size="sm" onPress={onResume}>
              {t('programs.resume')}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onPress={onPause}>
              {t('programs.pause')}
            </Button>
          )}
          <Button variant="ghost" size="sm" onPress={onLeave}>
            <span className="text-danger">{t('programs.leave')}</span>
          </Button>
        </div>
        <p className="text-xs text-muted">{t('programs.leaveHint')}</p>
      </Card.Content>
    </Card>
  )
}

export function ProgramsPage() {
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
    <section className="flex flex-col gap-5">
      <PageHeader
        title={t('pages.programs.title')}
        description={t('pages.programs.subtitle')}
        backTo="/routines"
      />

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

      <Card>
        <Card.Header>
          <SectionTitle>{t('programs.available')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          {eligible.length === 0 ? (
            <p className="text-sm text-muted">{t('programs.empty')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {eligible.map((program) => (
                <li
                  key={program.id}
                  className="flex flex-col gap-2 rounded-lg border border-border p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {localize(program.title, locale)}
                    </p>
                    <p className="text-xs text-muted">
                      {localize(program.summary, locale)}
                    </p>
                    <p className="text-xs text-muted">
                      {t('programs.meta', {
                        weeks: program.durationWeeks,
                        perWeek: program.sessionsPerWeek,
                      })}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    isDisabled={Boolean(enrollment)}
                    onPress={() =>
                      void start(program.id, profile?.trainingDays ?? [])
                    }
                  >
                    {enrollment ? t('programs.enrolled') : t('programs.start')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card.Content>
      </Card>
    </section>
  )
}
