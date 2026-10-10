import { Button, Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { exercisesById, routines } from '@/content'
import { useStartSession } from '@/features/player/startSession'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'
import { formatPrescription } from '@/lib/prescription'

export function RoutineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const startSession = useStartSession()
  const { isFavorite, toggle } = useFavorites()

  const [custom, setCustom] = useState<CustomRoutine | undefined>(undefined)
  const needsLoad = Boolean(id && repositories)
  const [loaded, setLoaded] = useState(!needsLoad)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null)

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

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{name}</h1>
          <p className="text-sm text-muted">
            {t('routines.minutes', {
              count: estimateRoutineMinutes(items),
            })}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={favorite}
          aria-label={favorite ? t('favorites.remove') : t('favorites.add')}
          onClick={() => {
            void toggle('routine', routineId)
          }}
          className="text-2xl leading-none"
        >
          {favorite ? '★' : '☆'}
        </button>
      </div>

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

      <Card>
        <Card.Header>
          <SectionTitle>{t('routines.items')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          <ul className="flex flex-col gap-2 text-sm">
            {items.map((item, index) => {
              if (item.kind === 'label') {
                return (
                  <li key={`${index}-label`}>
                    {localize(item.label, locale)}
                    {item.prescription
                      ? ` · ${formatPrescription(item.prescription, t)}`
                      : ''}
                  </li>
                )
              }
              const exercise = exercisesById.get(item.exerciseId)
              const name = exercise
                ? localize(exercise.name, locale)
                : item.exerciseId
              return (
                <li
                  key={`${index}-${item.exerciseId}`}
                  className="flex justify-between gap-3"
                >
                  {exercise ? (
                    <button
                      type="button"
                      onClick={() => setOpenExerciseId(item.exerciseId)}
                      aria-label={t('exercises.dialog.open', { name })}
                      className="min-w-0 text-left decoration-dotted underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                    >
                      {name}
                    </button>
                  ) : (
                    <span>{name}</span>
                  )}
                  <span className="shrink-0 text-muted">
                    {formatPrescription(item.prescription, t)}
                  </span>
                </li>
              )
            })}
          </ul>
        </Card.Content>
      </Card>

      <div className="flex flex-col gap-2">
        <Button
          variant="primary"
          onPress={() =>
            startSession({
              templateId: template?.id,
              titleKey: 'player.title',
              items,
            })
          }
        >
          {t('routines.execute')}
        </Button>

        {custom ? (
          <>
            <Link
              to={`/routines/${custom.id}/edit`}
              className="rounded-md bg-accent-soft px-3 py-2 text-center text-sm text-accent"
            >
              {t('routines.edit')}
            </Link>
            {confirmingDelete ? (
              <div className="flex gap-2">
                <Button variant="danger" onPress={() => void remove()}>
                  {t('routines.deleteConfirm')}
                </Button>
                <Button
                  variant="tertiary"
                  onPress={() => setConfirmingDelete(false)}
                >
                  {t('builder.cancel')}
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                onPress={() => setConfirmingDelete(true)}
              >
                {t('routines.delete')}
              </Button>
            )}
          </>
        ) : null}
      </div>

      <ExerciseInstructionsDialog
        exerciseId={openExerciseId}
        onClose={() => setOpenExerciseId(null)}
      />
    </section>
  )
}
