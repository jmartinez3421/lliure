import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { Carousel } from '@/components/ui/Carousel'
import { ColorCard } from '@/components/ui/ColorCard'
import { RoutineKindIcon } from '@/components/ui/RoutineKindIcon'
import { routineTone } from '@/components/ui/tones'
import { routines } from '@/content'
import type { CustomRoutine } from '@/domain/profile/types'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { RoutineItem, RoutineKind } from '@/domain/routine/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'
import type { SupportedLocale } from '@/domain/shared/locales'
import { localize } from '@/domain/shared/localized'
import { useFavorites } from '@/hooks/useFavorites'

type Entry = {
  id: string
  name: string
  items: RoutineItem[]
  kind: RoutineKind
  region?: BodyRegion
}

/** Acceso rápido a las rutinas favoritas del usuario, en tarjetas compactas. */
export function YourRoutines() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const repositories = useRepositoriesOrNull()
  const { favorites } = useFavorites()
  const [customs, setCustoms] = useState<CustomRoutine[]>([])

  useEffect(() => {
    if (!repositories) return
    let active = true
    repositories.routines
      .listCustom()
      .then((list) => {
        if (active) setCustoms(list)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  const entries = favorites
    .filter((favorite) => favorite.refType === 'routine')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((favorite): Entry | undefined => {
      const template = routines.find(
        (routine) =>
          (routine.id === favorite.refId || routine.slug === favorite.refId) &&
          !routine.deprecated,
      )
      const custom = customs.find((routine) => routine.id === favorite.refId)
      const items = template?.items ?? custom?.items
      const name = template?.name ?? custom?.name
      if (!name || !items) return undefined
      if (!items.some((item) => item.kind === 'exercise')) return undefined
      return {
        id: template?.id ?? custom?.id ?? favorite.refId,
        name: localize(name, locale),
        items,
        kind: template?.kind ?? custom?.kind ?? 'focus',
        region: template?.regions[0],
      }
    })
    .filter((entry): entry is Entry => Boolean(entry))
    .slice(0, 4)

  if (entries.length === 0) return null

  return (
    <Carousel
      title={t('today.yours.title')}
      action={
        <Link
          to="/explore"
          className="flex min-h-11 items-center font-display text-[15px] text-accent"
        >
          {t('today.yours.all')}
        </Link>
      }
    >
      {entries.map((entry) => (
        <ColorCard
          key={entry.id}
          to={`/routines/${entry.id}`}
          tone={routineTone(entry.kind, entry.region)}
          icon={<RoutineKindIcon kind={entry.kind} region={entry.region} />}
          title={entry.name}
          meta={t('routines.minutes', {
            count: estimateRoutineMinutes(entry.items),
          })}
        />
      ))}
    </Carousel>
  )
}
