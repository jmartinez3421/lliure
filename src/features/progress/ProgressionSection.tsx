import { Card } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import {
  progressionChecklist,
  sessionCompliance,
  suggestProgression,
  type ProgressionSuggestion,
} from '@/domain/progress/progression'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import type { SessionLog } from '@/domain/session/types'
import { formatPrescription } from '@/lib/prescription'

type Candidate = {
  log: SessionLog
  exerciseId: string
}

function mostRecentExerciseLogs(sessions: SessionLog[]): Candidate[] {
  const sorted = [...sessions].sort((a, b) =>
    (a.completedAt ?? a.startedAt).localeCompare(b.completedAt ?? b.startedAt),
  )
  const byExercise = new Map<string, SessionLog[]>()
  for (const log of sorted) {
    for (const item of log.completedItems) {
      const list = byExercise.get(item.exerciseId) ?? []
      list.push(log)
      byExercise.set(item.exerciseId, list)
    }
  }
  const candidates: Candidate[] = []
  for (const [exerciseId, logs] of byExercise) {
    const log = logs[logs.length - 1]
    if (log) candidates.push({ log, exerciseId })
  }
  return candidates.sort(
    (a, b) =>
      (b.log.completedAt ?? b.log.startedAt).localeCompare(
        a.log.completedAt ?? a.log.startedAt,
      ) || a.exerciseId.localeCompare(b.exerciseId),
  )
}

function painDelta(candidate: Candidate, sessions: SessionLog[]): number {
  const withExercise = sessions
    .filter((log) =>
      log.completedItems.some(
        (item) => item.exerciseId === candidate.exerciseId,
      ),
    )
    .sort((a, b) =>
      (a.completedAt ?? a.startedAt).localeCompare(
        b.completedAt ?? b.startedAt,
      ),
    )
  if (withExercise.length < 2) return 0
  const current = withExercise[withExercise.length - 1]
  const previous = withExercise[withExercise.length - 2]
  if (current?.postPain === undefined || previous?.postPain === undefined) {
    return 0
  }
  return current.postPain - previous.postPain
}

function SuggestionCard({
  candidate,
  sessions,
}: {
  candidate: Candidate
  sessions: SessionLog[]
}) {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { byId } = useExerciseCatalog()
  const exercise = byId.get(candidate.exerciseId)
  const planned = candidate.log.plannedItems.find(
    (item) => item.exerciseId === candidate.exerciseId,
  )
  if (!exercise || !planned) return null

  const suggestion: ProgressionSuggestion = suggestProgression({
    prescription: planned.prescription,
    compliance: sessionCompliance(candidate.log),
    painDelta: painDelta(candidate, sessions),
    abandoned: candidate.log.completedAt === undefined,
  })
  const checklist = progressionChecklist(candidate.log)
  const missingResponse = candidate.log.followUp24h === undefined

  return (
    <Card>
      <Card.Header>
        <SectionTitle>{t('progress.progression.title')}</SectionTitle>
        <Card.Description>{t('progress.progression.help')}</Card.Description>
      </Card.Header>
      <Card.Content>
        <p className="text-sm font-medium">{localize(exercise.name, locale)}</p>
        <dl className="mt-2 flex flex-col gap-1 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('progress.progression.variable')}</dt>
            <dd className="text-right">
              {t(`enums.progressionVariables.${suggestion.variable}`)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('progress.progression.next')}</dt>
            <dd className="text-right tabular-nums">
              {formatPrescription(suggestion.next, t)}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-sm text-muted">{t(suggestion.reasonKey)}</p>

        <ul className="mt-3 flex flex-col gap-1 text-xs">
          {checklist.map((item) => (
            <li key={item.key} className="flex items-center gap-2">
              <span aria-hidden>{item.done ? '✓' : '○'}</span>
              <span className={item.done ? 'text-muted' : 'text-foreground'}>
                {t(item.key)}
              </span>
            </li>
          ))}
        </ul>

        {missingResponse ? (
          <p className="mt-2 text-xs text-muted">
            {t('progress.progression.pendingResponse')}
          </p>
        ) : null}
      </Card.Content>
    </Card>
  )
}

export function ProgressionSection({ sessions }: { sessions: SessionLog[] }) {
  const { t } = useTranslation()
  const { byId } = useExerciseCatalog()
  const candidates = mostRecentExerciseLogs(sessions)
  const candidate = candidates.find((entry) => byId.has(entry.exerciseId))

  if (!candidate) {
    return (
      <Card>
        <Card.Header>
          <SectionTitle>{t('progress.progression.title')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          <p className="text-sm text-muted">
            {t('progress.progression.empty')}
          </p>
        </Card.Content>
      </Card>
    )
  }

  return <SuggestionCard candidate={candidate} sessions={sessions} />
}
