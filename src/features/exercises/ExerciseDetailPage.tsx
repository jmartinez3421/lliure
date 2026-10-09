import { Button, Card } from '@heroui/react'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { exercises } from '@/content'
import { useStartSession } from '@/features/player/startSession'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize, localizeList } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'
import { formatPrescription } from '@/lib/prescription'

function ListBlock({
  title,
  items,
  ordered,
}: {
  title: string
  items: string[]
  ordered?: boolean
}) {
  if (items.length === 0) return null
  const ListTag = ordered ? 'ol' : 'ul'
  return (
    <div>
      <h2 className="text-sm font-medium">{title}</h2>
      <ListTag
        className={`mt-1 pl-5 text-sm text-muted ${ordered ? 'list-decimal' : 'list-disc'}`}
      >
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ListTag>
    </div>
  )
}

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

  const exercise = exercises.find((item) => item.slug === slug)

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

  const favorite = isFavorite('exercise', exercise.id)
  const relatedLocale = locale

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">
            {localize(exercise.name, locale)}
          </h1>
          <p className="text-sm text-muted">
            {localize(exercise.summary, locale)}
          </p>
        </div>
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
      </div>

      <div className="flex flex-wrap gap-1">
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

      <ListBlock
        title={t('exercises.detail.instructions')}
        items={localizeList(exercise.instructions, relatedLocale)}
        ordered
      />
      <ListBlock
        title={t('exercises.detail.cues')}
        items={localizeList(exercise.cues, relatedLocale)}
      />
      <ListBlock
        title={t('exercises.detail.mistakes')}
        items={localizeList(exercise.commonMistakes, relatedLocale)}
      />
      <ListBlock
        title={t('exercises.detail.stopSignals')}
        items={localizeList(exercise.stopSignals, relatedLocale)}
      />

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

      <p className="text-xs text-muted">
        {t('exercises.detail.evidence')}:{' '}
        {exercise.evidence
          .map((reference) => t(`enums.evidence.${reference.level}`))
          .join(', ')}
      </p>
      <p className="text-xs text-muted">{t('library.disclaimer')}</p>
    </section>
  )
}
