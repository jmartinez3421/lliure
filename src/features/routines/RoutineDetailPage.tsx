import { Card } from '@heroui/react'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { TactileButton } from '@/components/gamification/TactileButton'
import { FavoriteButton } from '@/components/ui/FavoriteButton'
import { MenuIcon, PlayIcon } from '@/components/ui/icons'
import { RoutineKindIcon } from '@/components/ui/RoutineKindIcon'
import { Tag } from '@/components/ui/Tag'
import { routineTone, toneClass } from '@/components/ui/tones'
import { estimatedXp } from '@/domain/gamification'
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
        <Link to="/explore" className="text-accent underline">
          {t('pages.routines.title')}
        </Link>
      </div>
    )
  }

  const favorite = isFavorite('routine', routineId)
  const kind = custom?.kind ?? template?.kind ?? 'focus'
  const minutes = estimateRoutineMinutes(items)
  const exerciseCount = items.filter((item) => item.kind === 'exercise').length

  async function remove() {
    if (!custom || !repositories) return
    await repositories.routines.deleteCustom(custom.id).catch(() => undefined)
    void navigate('/explore')
  }

  function requestDelete() {
    setMenuOpen(false)
    setConfirmingDelete(true)
  }

  return (
    <section className="flex flex-col gap-4">
      <PageHeader title={name}>
        <div className="flex items-center">
          <FavoriteButton
            selected={favorite}
            onToggle={() => void toggle('routine', routineId)}
            className="tone-amber text-tone-edge"
          />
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

      <div
        className={`${toneClass(routineTone(kind, regions[0]))} block-tone relative flex flex-col gap-4 overflow-hidden p-4`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-5 -right-6 opacity-20 [&_svg]:size-36"
        >
          <RoutineKindIcon kind={kind} region={regions[0]} />
        </span>
        <div className="relative flex flex-col gap-2">
          <p className="font-display text-sm">
            {template
              ? t(`enums.routineKinds.${template.kind}`)
              : t('routines.mine')}
          </p>
          {template ? (
            <p className="pr-16 text-lg leading-snug font-medium">
              {localize(template.summary, locale)}
            </p>
          ) : null}
          <p className="font-display text-[15px]">
            {t('routines.minutes', { count: minutes })} ·{' '}
            {t('recommendation.exercises', { count: exerciseCount })} ·{' '}
            {t('floki.xp', { value: estimatedXp(minutes) })}
          </p>
        </div>
        <TactileButton
          variant="primary"
          className="relative w-full"
          isDisabled={exerciseCount === 0}
          onPress={() =>
            startSession({
              templateId: template?.id,
              titleKey: 'player.title',
              restMode: usePrescribedRest ? 'routine' : 'user',
              items,
            })
          }
        >
          <PlayIcon />
          {t('routines.execute')}
        </TactileButton>
      </div>

      {exerciseCount === 0 ? (
        <p className="text-[15px] text-muted">
          {t('customExercises.emptyRoutine')}{' '}
          <Link
            to={`/routines/${routineId}/edit`}
            className="text-accent underline underline-offset-2"
          >
            {t('routines.edit')}
          </Link>
        </p>
      ) : null}

      <label className="flex min-h-11 items-center gap-3 text-[15px]">
        <input
          type="checkbox"
          checked={usePrescribedRest}
          onChange={(event) => setUsePrescribedRest(event.target.checked)}
        />
        <span>{t('routines.usePrescribedRest')}</span>
      </label>

      <Card>
        <Card.Header>
          <SectionTitle>{t('routines.items')}</SectionTitle>
        </Card.Header>
        <Card.Content className="flex flex-col gap-4">
          {groupRoutineByPhase(items, byId, kind).map((group, groupIndex) => (
            <section key={`${groupIndex}-${group.phase}`}>
              <h3 className="flex items-center gap-2 text-base text-accent before:h-3 before:w-3 before:rounded-full before:bg-accent">
                {t(`enums.phases.${group.phase}`)}
              </h3>
              <ul className="mt-1 flex flex-col divide-y-2 divide-border text-[15px]">
                {group.items.map((item, index) => {
                  if (item.kind === 'label') {
                    return (
                      <li
                        key={`${group.phase}-${index}-label`}
                        className="py-2.5"
                      >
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
                      className="flex min-h-11 items-center justify-between gap-3 py-1"
                    >
                      <span className="min-w-0">
                        {exercise ? (
                          <button
                            type="button"
                            onClick={() => setOpenExerciseId(item.exerciseId)}
                            aria-label={t('exercises.dialog.open', { name })}
                            className="min-h-11 text-left leading-snug font-semibold underline decoration-border decoration-2 underline-offset-4"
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
                      <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">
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
            <SectionTitle>{t('routines.detail.summary')}</SectionTitle>
          </Card.Header>
          <Card.Content className="flex flex-col gap-2 text-[15px]">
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
            <div className="mt-1 flex flex-wrap gap-1.5">
              {regions.map((region) => (
                <Tag key={region}>{t(`enums.regions.${region}`)}</Tag>
              ))}
            </div>
          </Card.Content>
        </Card>
      ) : null}

      {template ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('routines.detail.safety')}</SectionTitle>
          </Card.Header>
          <Card.Content>
            <ul className="list-disc pl-5 text-[15px] text-muted">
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

      {template ? (
        <Link
          to={`/routines/new?from=${template.id}`}
          className="button button--secondary min-h-12 w-full"
        >
          {t('routines.adapt')}
        </Link>
      ) : null}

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
