import { Button } from '@heroui/react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { findProtocol, type WellnessProtocol } from '@/content/wellness'
import type { SupportedLocale } from '@/domain/shared/locales'
import type { WellnessConfig } from '@/domain/wellness/types'
import { speak } from '@/infrastructure/audio/speech'
import { CUSTOM_SLUG } from './timeline'
import { useWellnessPlayer } from './useWellnessPlayer'
import { WellnessSession } from './WellnessSession'
import { CustomBreathSetup, WellnessSetup } from './WellnessSetup'

const HAPPY = WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-rebel')!

/** Preparación, práctica y cierre de un protocolo de Calma. */
export function WellnessPlayPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const protocol = findProtocol(slug)
  if (!protocol && slug !== CUSTOM_SLUG) {
    return <Navigate to="/wellness" replace />
  }
  return <WellnessPlay key={slug} slug={slug} protocol={protocol} />
}

function WellnessPlay({
  slug,
  protocol,
}: {
  slug: string
  protocol?: WellnessProtocol
}) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const repositories = useRepositoriesOrNull()
  const locale = (i18n.resolvedLanguage ?? 'es') as SupportedLocale
  const [ready, setReady] = useState(false)

  const cues = protocol?.kind === 'meditation' ? protocol.cues : undefined
  const player = useWellnessPlayer(
    useCallback(
      (cue: string, config: WellnessConfig) => {
        const text = cues?.[cue]?.[locale]
        if (text && config.options?.voice) speak(text, locale)
      },
      [cues, locale],
    ),
  )
  const { restore, run, practice, segment, log } = player

  // Si esta misma práctica quedó a medias, se retoma en pausa.
  useEffect(() => {
    let active = true
    Promise.resolve(repositories?.activeWellness.load())
      .catch(() => undefined)
      .then((snapshot) => {
        if (!active) return
        if (snapshot?.config.slug === slug) restore(snapshot)
        setReady(true)
      })
    return () => {
      active = false
    }
  }, [repositories, slug, restore])

  if (!ready) return <PageSkeleton />

  const title =
    protocol?.name[locale] ??
    practice?.config.custom?.name ??
    t('calm.custom.name')

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col p-4 text-foreground"
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 1rem)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 1rem)',
      }}
    >
      {!run ? (
        protocol ? (
          <WellnessSetup
            protocol={protocol}
            suggestedMinutes={Number(params.get('min')) || undefined}
            onStart={player.start}
          />
        ) : (
          <CustomBreathSetup onStart={player.start} />
        )
      ) : run.status === 'finished' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <WolfAnimation clip={HAPPY} className="w-full max-w-64" />
          <h1 className="text-2xl font-semibold">{t('calm.done')}</h1>
          <p className="text-sm text-muted">
            {log
              ? t('calm.logged', { count: log.minutes })
              : t('calm.tooShort')}
          </p>
          <FlokiBubble>
            {t(log?.completed ? 'calm.floki.done' : 'calm.floki.partial')}
          </FlokiBubble>
          <Button variant="primary" onPress={() => void navigate('/wellness')}>
            {t('calm.back')}
          </Button>
        </div>
      ) : (
        <WellnessSession
          player={player}
          title={title}
          posture={protocol?.kind === 'meditation' ? protocol.posture : 'lotus'}
          cueText={segment?.cue ? cues?.[segment.cue]?.[locale] : undefined}
        />
      )}
    </main>
  )
}
