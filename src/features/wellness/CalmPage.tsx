import { Button, Card } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ListRow } from '@/components/ui/ListRow'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { SectionTitle } from '@/components/ui/SectionTitle'
import {
  findProtocol,
  wellnessProtocols,
  type WellnessProtocol,
} from '@/content/wellness'
import type { SupportedLocale } from '@/domain/shared/locales'
import { CalmEvolution } from './CalmEvolution'
import { CUSTOM_SLUG } from './timeline'
import { useWellnessData } from './useWellnessData'

const FILTERS = [2, 5, 10, 15] as const
type Filter = (typeof FILTERS)[number]

/** El último filtro es «15 o más». El temporizador cabe siempre. */
function fits(protocol: WellnessProtocol, filter: Filter | undefined): boolean {
  if (filter === undefined || protocol.kind === 'timer') return true
  return protocol.minutes.some((minutes) =>
    filter === 15 ? minutes >= 15 : minutes === filter,
  )
}

const KINDS = ['breathing', 'meditation', 'timer'] as const

export function CalmPage() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const { sessions, active, discardActive } = useWellnessData()
  const [filter, setFilter] = useState<Filter | undefined>(undefined)
  const [nowMs] = useState(() => Date.now())

  const pending =
    active && (active.config.custom ? 'custom' : active.config.slug)
  const pendingName =
    pending === 'custom'
      ? (active?.config.custom?.name ?? t('calm.custom.name'))
      : pending && findProtocol(pending)?.name[locale]
  const query = filter ? `?min=${filter}` : ''

  return (
    <section className="flex flex-col gap-5">
      <ScreenHeader
        title={t('pages.calm.title')}
        description={t('pages.calm.subtitle')}
      />

      {pending && pendingName ? (
        <Card>
          <Card.Header>
            <SectionTitle>{t('calm.pending')}</SectionTitle>
            <Card.Description>{pendingName}</Card.Description>
          </Card.Header>
          <Card.Content className="flex flex-row flex-wrap items-center gap-2">
            <Link
              to={`/wellness/play/${pending}`}
              className="flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-foreground"
            >
              {t('calm.continue')}
            </Link>
            <Button variant="tertiary" onPress={() => void discardActive()}>
              {t('today.resume.discard')}
            </Button>
          </Card.Content>
        </Card>
      ) : null}

      <div
        role="group"
        aria-label={t('calm.filter')}
        className="flex flex-wrap gap-2"
      >
        {[undefined, ...FILTERS].map((option) => (
          <button
            key={option ?? 'all'}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors ${
              filter === option
                ? 'bg-accent-soft text-accent'
                : 'bg-surface-secondary text-muted'
            }`}
          >
            {option === undefined
              ? t('calm.any')
              : option === 15
                ? t('calm.orMore', { count: option })
                : t('calm.minutes', { count: option })}
          </button>
        ))}
      </div>

      {KINDS.map((kind) => {
        const items = wellnessProtocols.filter(
          (protocol) => protocol.kind === kind && fits(protocol, filter),
        )
        return (
          <div key={kind} className="flex flex-col gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {t(`calm.kinds.${kind}`)}
            </h2>
            {items.length === 0 ? (
              <p className="text-sm text-muted">{t('calm.none')}</p>
            ) : null}
            {items.map((protocol) => (
              <ListRow
                key={protocol.slug}
                to={`/wellness/play/${protocol.slug}${query}`}
                variant="card"
                title={protocol.name[locale]}
                meta={protocol.summary[locale]}
                trailing={
                  <span className="text-xs tabular-nums text-wellness-aurora">
                    {t('calm.range', {
                      from: protocol.minutes[0],
                      to: protocol.minutes.at(-1),
                    })}
                  </span>
                }
              />
            ))}
            {kind === 'timer' ? (
              <ListRow
                to={`/wellness/play/${CUSTOM_SLUG}`}
                variant="card"
                title={t('calm.custom.name')}
                meta={t('calm.custom.summary')}
              />
            ) : null}
          </div>
        )
      })}

      <p className="text-xs text-muted">{t('calm.disclaimer')}</p>

      <CalmEvolution sessions={sessions} nowMs={nowMs} />
    </section>
  )
}
