import { Button } from '@heroui/react'
import { useState } from 'react'
import { ExerciseDemo } from '@/components/mascot/ExerciseDemo'
import { ConfirmActionDialog } from '@/components/ui/ConfirmActionDialog'
import { ExerciseInstructions } from '@/components/ui/ExerciseInstructions'
import { PageHeader } from '@/components/ui/PageHeader'
import { TactileButton } from '@/components/gamification/TactileButton'
import { FavoriteButton } from '@/components/ui/FavoriteButton'
import { PlayIcon } from '@/components/ui/icons'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Tag } from '@/components/ui/Tag'
import { REGION_TONE, toneClass } from '@/components/ui/tones'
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
    <div className="flex flex-col gap-1">
      <SectionHeading>{title}</SectionHeading>
      <ul className="flex flex-wrap gap-2.5">
        {related.map((exercise) => (
          <li key={exercise.id}>
            <Link to={`/exercises/${exercise.slug}`} className="chip-key py-2">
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
        <Link to="/explore?tab=exercises" className="text-accent underline">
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
    void navigate('/explore?tab=exercises')
  }

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        title={localize(exercise.name, locale)}
        description={localize(exercise.summary, locale)}
      >
        <FavoriteButton
          selected={favorite}
          onToggle={() => void toggle('exercise', exercise.id)}
          className="tone-amber text-tone-edge"
        />
      </PageHeader>

      <div
        className={`${toneClass(REGION_TONE[exercise.regions[0] ?? 'full-body'])} block-tone p-2`}
      >
        <div className="rounded-[1.35rem] bg-surface text-foreground [--surface-tertiary:var(--tone-soft)]">
          <ExerciseDemo exercise={exercise} className="h-64" />
        </div>
        <div className="flex items-center justify-between gap-3 px-2 pt-3 pb-2">
          <p>
            <span className="block text-sm">
              {t('exercises.detail.prescription')}
            </span>
            <span className="font-display text-xl">
              {formatPrescription(exercise.defaultPrescription, t)}
            </span>
          </p>
          <TactileButton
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
            <PlayIcon />
            {t('exercises.detail.practice')}
          </TactileButton>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {custom ? <Tag tone="accent">{t('customExercises.own')}</Tag> : null}
        {exercise.regions.map((item) => (
          <Tag key={item}>{t(`enums.regions.${item}`)}</Tag>
        ))}
        {exercise.methods.map((item) => (
          <Tag key={item} tone="secondary">
            {t(`enums.methods.${item}`)}
          </Tag>
        ))}
      </div>

      {custom ? (
        <p
          role="note"
          className="rounded-3xl bg-accent-soft px-4 py-3 text-[15px] text-accent"
        >
          {t('customExercises.unreviewed')}
        </p>
      ) : null}

      {custom ? (
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/exercises/${exercise.slug}/edit`}
            className="button button--secondary"
          >
            {t('customExercises.edit')}
          </Link>
          <Button variant="secondary" onPress={() => setConfirmingDelete(true)}>
            {t('customExercises.delete')}
          </Button>
        </div>
      ) : null}

      <ConfirmActionDialog
        isOpen={custom && confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title={t('customExercises.deleteConfirm')}
        message={t('customExercises.deleteWarning')}
        onConfirm={remove}
      />

      <ExerciseInstructions exercise={exercise} locale={relatedLocale} />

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
          <h2 className="text-lg">{t('exercises.resources.title')}</h2>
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
