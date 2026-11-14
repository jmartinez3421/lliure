import { Button, Card } from '@heroui/react'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { MenuIcon } from '@/components/ui/icons'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { routines } from '@/content'
import { useStartSession } from '@/features/player/startSession'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import {
  groupRoutineByPhase,
  routineGoalFor,
  routineLevelFor,
} from '@/domain/routine/structure'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize, localizeList } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'
import { formatPrescription } from '@/lib/prescription'
import { RoutineActionsDrawer } from './RoutineActionsDrawer'

export function RoutineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const { byId } = useExerciseCatalog()
  const startSession = useStartSession()
  const { isFavorite, toggle } = useFavorites()

  const [custom, setCustom] = useState<CustomRoutine | undefined>(undefined)
  const needsLoad = Boolean(id && repositories)
  const [loaded, setLoaded] = useState(!needsLoad)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)
  const [usePrescribedRest, setUsePrescribedRest] = useState(false)

  useEffect(() => {
    if (!needsLoad || !repositories || !id) return
    let active = true
    repositories.routines
      .listCustom()
      .then((list) => {
        if (active) {
          setCustom(list.find((routine) => routine.id === id))
          setLoaded(true)
        }
      })
      .catch(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [needsLoad, repositories, id])

  const template = routines.find(
    (routine) => routine.id === id || routine.slug === id,
  )
  const name = custom
    ? localize(custom.name, locale)
    : template
      ? localize(template.name, locale)
      : undefined
  const items = custom?.items ?? template?.items ?? []
  const regions = template?.regions ?? []
  const routineId = custom?.id ?? template?.id ?? ''

  if (template?.deprecated && template.replacedBy) {
    const replacement = routines.find(
      (routine) => routine.id === template.replacedBy,
    )
    if (replacement) {
      return <Navigate to={`/routines/${replacement.id}`} replace />
    }
  }

  if (!loaded && !template) return <PageSkeleton />

  if (!name) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <p className="text-sm text-muted">{t('routines.notFound')}</p>
        <Link to="/routines" className="text-accent underline">
          {t('pages.routines.title')}
        </Link>
      </div>
    )
  }

  const favorite = isFavorite('routine', routineId)

  async function remove() {
    if (!custom || !repositories) return
    await repositories.routines.deleteCustom(custom.id).catch(() => undefined)
    void navigate('/routines')
  }

  function requestDelete() {
    setMenuOpen(false)
    setConfirmingDelete(true)
  }

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        title={name}
        description={t('routines.minutes', {
          count: estimateRoutineMinutes(items),
        })}
      >
        <div className="flex items-center">
          <button
            type="button"
            aria-pressed={favorite}
            aria-label={favorite ? t('favorites.remove') : t('favorites.add')}
            onClick={() => {
              void toggle('routine', routineId)
            }}
            className="flex size-11 items-center justify-center rounded-full text-2xl leading-none active:bg-surface-secondary"
          >
            {favorite ? '★' : '☆'}
          </button>
          {custom ? (
            <button
              type="button"
              aria-label={t('routines.menu')}
              aria-haspopup="dialog"
              onClick={() => setMenuOpen(true)}
              className="flex size-11 items-center justify-center rounded-full text-muted active:bg-surface-secondary"
            >
              <MenuIcon className="h-6 w-6" />
            </button>
          ) : null}
        </div>
      </PageHeader>

      {regions.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {regions.map((region) => (
            <span
              key={region}
              className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-muted"
            >
              {t(`enums.regions.${region}`)}
            </span>
          ))}
        </div>
      ) : null}

      {template ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('routines.detail.summary')}</SectionTitle>
          </Card.Header>
          <Card.Content className="flex flex-col gap-2 text-sm">
            <p>{localize(template.summary, locale)}</p>
            <p>
              <span className="text-muted">{t('routines.detail.goal')}: </span>
              {t(`enums.goals.${routineGoalFor(template)}`)}
            </p>
            <p>
              <span className="text-muted">{t('routines.detail.level')}: </span>
              {t(`enums.levels.${routineLevelFor(template)}`)}
            </p>
            <p>
              <span className="text-muted">
                {t('routines.detail.equipment')}:{' '}
              </span>
              {template.equipment
                .map((equipment) => t(`enums.equipment.${equipment}`))
                .join(', ')}
            </p>
          </Card.Content>
        </Card>
      ) : null}

      <Card>
        <Card.Header>
          <SectionTitle>{t('routines.items')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-4">
          {groupRoutineByPhase(
            items,
            byId,
            custom?.kind ?? template?.kind ?? 'focus',
          ).map((group, groupIndex) => (
            <section key={`${groupIndex}-${group.phase}`}>
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                {t(`enums.phases.${group.phase}`)}
              </h3>
              <ul className="mt-1 flex flex-col gap-2 text-sm">
                {group.items.map((item, index) => {
                  if (item.kind === 'label') {
                    return (
                      <li key={`${group.phase}-${index}-label`}>
                        <span>{localize(item.label, locale)}</span>
                        {item.prescription ? (
                          <span className="text-muted">
                            {' · '}
                            {formatPrescription(item.prescription, t)}
                          </span>
                        ) : null}
                        {item.note &&
                        localize(item.note, locale) !==
                          localize(item.label, locale) ? (
                          <span className="block text-xs text-muted">
                            {localize(item.note, locale)}
                          </span>
                        ) : null}
                      </li>
                    )
                  }
                  const exercise = byId.get(item.exerciseId)
                  const name = exercise
                    ? localize(exercise.name, locale)
                    : item.exerciseId
                  return (
                    <li
                      key={`${group.phase}-${index}-${item.exerciseId}`}
                      className="flex justify-between gap-3"
                    >
                      <span className="min-w-0">
                        {exercise ? (
                          <button
                            type="button"
                            onClick={() => setOpenExerciseId(item.exerciseId)}
                            aria-label={t('exercises.dialog.open', { name })}
                            className="text-left decoration-dotted underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                          >
                            {name}
                          </button>
                        ) : (
                          <span>{name}</span>
                        )}
                        {item.note ? (
                          <span className="block text-xs text-muted">
                            {localize(item.note, locale)}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-muted">
                        {formatPrescription(item.prescription, t)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </Card.Content>
      </Card>

      {template ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('routines.detail.safety')}</SectionTitle>
          </Card.Header>
          <Card.Content>
            <ul className="list-disc pl-5 text-sm text-muted">
              {localizeList(template.safetyNotes, locale).map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            {template.evidence.length > 0 ? (
              <p className="mt-3 text-xs text-muted">
                {t('routines.detail.evidence')}:{' '}
                {template.evidence
                  .map((reference) => t(`enums.evidence.${reference.level}`))
                  .join(', ')}
              </p>
            ) : null}
          </Card.Content>
        </Card>
      ) : null}

      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={usePrescribedRest}
            onChange={(event) => setUsePrescribedRest(event.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <span>{t('routines.usePrescribedRest')}</span>
        </label>
        {items.every((item) => item.kind !== 'exercise') ? (
          <p className="text-sm text-muted">
            {t('customExercises.emptyRoutine')}{' '}
            <Link
              to={`/routines/${routineId}/edit`}
              className="text-accent underline-offset-2 hover:underline"
            >
              {t('routines.edit')}
            </Link>
          </p>
        ) : null}
        <Button
          variant="primary"
          className="min-h-12 w-full rounded-2xl"
          isDisabled={items.every((item) => item.kind !== 'exercise')}
          onPress={() =>
            startSession({
              templateId: template?.id,
              titleKey: 'player.title',
              restMode: usePrescribedRest ? 'routine' : 'user',
              items,
            })
          }
        >
          {t('routines.execute')}
        </Button>

        {template ? (
          <Link
            to={`/routines/new?from=${template.id}`}
            className="rounded-md border border-field-border px-3 py-2 text-center text-sm text-muted"
          >
            {t('routines.adapt')}
          </Link>
        ) : null}
      </div>

      {custom ? (
        <>
          <RoutineActionsDrawer
            isOpen={menuOpen}
            onOpenChange={setMenuOpen}
            routineId={custom.id}
            routineName={name}
            onRequestDelete={requestDelete}
          />
          <ConfirmActionDialog
            isOpen={confirmingDelete}
            onOpenChange={setConfirmingDelete}
            title={t('routines.deleteTitle')}
            message={t('routines.deleteWarning')}
            onConfirm={remove}
          />
        </>
      ) : null}

      <ExerciseInstructionsDialog
        exerciseId={openExerciseId}
        onClose={() => setOpenExerciseId(null)}
      />
    </section>
  )
}
