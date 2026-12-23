import { Button } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { FlokiIdle } from '@/components/mascot/FlokiIdle'
import { openStage } from '@/components/mascot3d/open-stage'
import { TundraScene } from '@/components/mascot/TundraScene'
import { Carousel } from '@/components/ui/Carousel'
import { ColorCard } from '@/components/ui/ColorCard'
import { LotusIcon, MoonIcon, TimerIcon, WaveIcon } from '@/components/ui/icons'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { wellnessTone } from '@/components/ui/tones'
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
const KIND_ICONS = {
  breathing: WaveIcon,
  meditation: LotusIcon,
  timer: TimerIcon,
} as const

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
    <section className="tone-aurora flex flex-col gap-5">
      <div className="block-tone relative overflow-hidden">
        <TundraScene night />
        <div className="relative flex items-end">
          <header className="flex-1 self-center py-5 pl-5">
            <h1 className="text-3xl leading-tight tracking-tight">
              {t('pages.calm.title')}
            </h1>
            <p className="mt-1 text-[15px] leading-snug">
              {t('pages.calm.subtitle')}
            </p>
          </header>
          <FlokiIdle
            mood="lotus"
            className={`shrink-0 ${openStage ? 'mt-1 w-44' : '-mt-4 w-48'}`}
          />
        </div>
      </div>

      {pending && pendingName ? (
        <section className="tone-glacier block-tone flex flex-col gap-3 p-4">
          <div>
            <h2 className="text-xl leading-tight">{t('calm.pending')}</h2>
            <p className="text-[15px]">{pendingName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/wellness/play/${pending}`}
              className="button button--primary"
            >
              {t('calm.continue')}
            </Link>
            <Button variant="tertiary" onPress={() => void discardActive()}>
              {t('today.resume.discard')}
            </Button>
          </div>
        </section>
      ) : null}

      <div
        role="group"
        aria-label={t('calm.filter')}
        className="carousel -my-1"
      >
        {[undefined, ...FILTERS].map((option) => (
          <button
            key={option ?? 'all'}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className="chip-key"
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
        const Icon = KIND_ICONS[kind]
        if (items.length === 0) {
          return (
            <div key={kind}>
              <SectionHeading>{t(`calm.kinds.${kind}`)}</SectionHeading>
              <p className="text-[15px] text-muted">{t('calm.none')}</p>
            </div>
          )
        }
        return (
          <Carousel
            key={kind}
            title={t(`calm.kinds.${kind}`)}
            itemClassName="w-[44vw] max-w-48"
          >
            {items.map((protocol) => (
              <ColorCard
                key={protocol.slug}
                to={`/wellness/play/${protocol.slug}${query}`}
                tone={wellnessTone(protocol.slug)}
                icon={
                  protocol.kind === 'meditation' &&
                  protocol.posture === 'supine' ? (
                    <MoonIcon />
                  ) : (
                    <Icon />
                  )
                }
                title={protocol.name[locale]}
                summary={protocol.summary[locale]}
                meta={t('calm.range', {
                  from: protocol.minutes[0],
                  to: protocol.minutes.at(-1),
                })}
              />
            ))}
            {kind === 'timer' ? (
              <ColorCard
                to={`/wellness/play/${CUSTOM_SLUG}`}
                tone="amber"
                icon={<WaveIcon />}
                title={t('calm.custom.name')}
                summary={t('calm.custom.summary')}
              />
            ) : null}
          </Carousel>
        )
      })}

      <p className="text-sm text-muted">{t('calm.disclaimer')}</p>

      <CalmEvolution sessions={sessions} nowMs={nowMs} />
    </section>
  )
}
