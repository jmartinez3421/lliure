import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { ExerciseInstructions } from '@/components/ui/ExerciseInstructions'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { exercises, sources } from '@/content'
import { useStartSession } from '@/features/player/startSession'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'
import { formatPrescription } from '@/lib/prescription'

function RelatedLinks({
  title,
  ids,
  locale,
}: {
  title: string
  ids: string[]
  locale: SupportedLocale
}) {
  const related = ids
    .map((id) => exercises.find((exercise) => exercise.id === id))
    .filter((exercise): exercise is NonNullable<typeof exercise> =>
      Boolean(exercise),
    )
  if (related.length === 0) return null
  return (
    <div>
      <h2 className="text-sm font-medium">{title}</h2>
      <ul className="mt-1 flex flex-wrap gap-2">
        {related.map((exercise) => (
          <li key={exercise.id}>
            <Link
              to={`/exercises/${exercise.slug}`}
              className="text-sm text-accent underline-offset-2 hover:underline"
            >
              {localize(exercise.name, locale)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ExerciseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { isFavorite, toggle } = useFavorites()
  const startSession = useStartSession()
  const navigate = useNavigate()
  const repositories = useRepositoriesOrNull()
  const catalog = useExerciseCatalog()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const exercise = catalog.exercises.find((item) => item.slug === slug)

  if (catalog.loading && !exercise) return <PageSkeleton />

  if (!exercise) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <p className="text-sm text-muted">{t('exercises.detail.notFound')}</p>
        <Link to="/exercises" className="text-accent underline">
          {t('pages.exercises.title')}
        </Link>
      </div>
    )
  }

  const custom = catalog.isCustom(exercise.id)
  const favorite = isFavorite('exercise', exercise.id)
  const relatedLocale = locale

  async function remove() {
    if (!exercise || !repositories) return
    await repositories.exercises
      .deleteCustom(exercise.id)
      .catch(() => undefined)
    await catalog.reload()
    void navigate('/exercises')
  }

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        title={localize(exercise.name, locale)}
        description={localize(exercise.summary, locale)}
      >
        <button
          type="button"
          aria-pressed={favorite}
          aria-label={favorite ? t('favorites.remove') : t('favorites.add')}
          onClick={() => {
            void toggle('exercise', exercise.id)
          }}
          className="text-2xl leading-none"
        >
          {favorite ? '★' : '☆'}
        </button>
      </PageHeader>

      <div className="flex flex-wrap gap-1">
        {custom ? (
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
            {t('customExercises.own')}
          </span>
        ) : null}
        {exercise.regions.map((item) => (
          <span
            key={item}
            className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-muted"
          >
            {t(`enums.regions.${item}`)}
          </span>
        ))}
        {exercise.methods.map((item) => (
          <span
            key={item}
            className="rounded-full bg-brand-secondary/15 px-2 py-0.5 text-xs text-brand-secondary"
          >
            {t(`enums.methods.${item}`)}
          </span>
        ))}
      </div>

      {custom ? (
        <p
          role="note"
          className="rounded-lg bg-accent-soft p-3 text-sm text-accent"
        >
          {t('customExercises.unreviewed')}
        </p>
      ) : null}

      {custom ? (
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/exercises/${exercise.slug}/edit`}
            className="rounded-md bg-accent-soft px-3 py-2 text-sm text-accent"
          >
            {t('customExercises.edit')}
          </Link>
          {confirmingDelete ? (
            <>
              <Button variant="danger" onPress={() => void remove()}>
                {t('customExercises.deleteConfirm')}
              </Button>
              <Button
                variant="tertiary"
                onPress={() => setConfirmingDelete(false)}
              >
                {t('builder.cancel')}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              onPress={() => setConfirmingDelete(true)}
            >
              {t('customExercises.delete')}
            </Button>
          )}
        </div>
      ) : null}

      {custom && confirmingDelete ? (
        <p className="text-sm text-danger">
          {t('customExercises.deleteWarning')}
        </p>
      ) : null}

      <ExerciseInstructions exercise={exercise} locale={relatedLocale} />

      <Card>
        <Card.Header>
          <SectionTitle>{t('exercises.detail.prescription')}</SectionTitle>
        </Card.Header>
        <Card.Content>
          <p className="text-sm">
            {formatPrescription(exercise.defaultPrescription, t)}
          </p>
          <div className="mt-3">
            <Button
              variant="primary"
              onPress={() =>
                startSession({
                  titleKey: 'player.title',
                  items: [
                    {
                      kind: 'exercise',
                      exerciseId: exercise.id,
                      prescription: exercise.defaultPrescription,
                    },
                  ],
                })
              }
            >
              {t('exercises.detail.practice')}
            </Button>
          </div>
        </Card.Content>
      </Card>

      <RelatedLinks
        title={t('exercises.detail.regressions')}
        ids={exercise.regressions}
        locale={locale}
      />
      <RelatedLinks
        title={t('exercises.detail.progressions')}
        ids={exercise.progressions}
        locale={locale}
      />
      <RelatedLinks
        title={t('exercises.detail.alternatives')}
        ids={exercise.alternatives ?? []}
        locale={locale}
      />

      {exercise.externalResources && exercise.externalResources.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">
            {t('exercises.resources.title')}
          </h2>
          <ul className="flex flex-col gap-2 text-sm">
            {exercise.externalResources.map((resource) => (
              <li key={resource.url} className="flex flex-col gap-0.5">
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline-offset-2 hover:underline"
                >
                  {resource.source}
                </a>
                <span className="text-xs text-muted">
                  {t(`exercises.resources.type.${resource.type}`)} ·{' '}
                  {t(`exercises.resources.status.${resource.status}`)}
                </span>
                {resource.note ? (
                  <span className="text-xs text-muted">
                    {localize(resource.note, locale)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            {t('exercises.resources.disclaimer')}
          </p>
        </section>
      ) : null}

      {custom ? null : (
        <div className="flex flex-col gap-1 text-xs text-muted">
          <p>
            {t('exercises.detail.evidence')}:{' '}
            {exercise.evidence
              .map((reference) => t(`enums.evidence.${reference.level}`))
              .join(', ')}
          </p>
          {exercise.evidence.map((reference) => {
            const source = reference.sourceId
              ? sources.find((item) => item.id === reference.sourceId)
              : undefined
            if (!source) return null
            return (
              <a
                key={source.id}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline-offset-2 hover:underline"
              >
                {localize(source.label, locale)}
              </a>
            )
          })}
        </div>
      )}
      <p className="text-xs text-muted">{t('library.disclaimer')}</p>
    </section>
  )
}
