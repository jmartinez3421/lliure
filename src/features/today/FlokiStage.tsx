import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { TundraScene } from '@/components/mascot/TundraScene'
import { Floki } from '@/components/mascot3d/Floki'
import { openStage } from '@/components/mascot3d/open-stage'
import { FLOKI_TAP_KEYS, type FlokiLine } from '@/domain/gamification'
import type { WolfOutfit } from '@/domain/mascot/types'
import { useFeedback } from '@/hooks/useFeedback'

const clip = (id: string) => WOLF_CLIPS.find((item) => item.id === id)!
const REBEL = clip('floki-idle-rebel')
const TIRED = clip('floki-idle-tired')
const WINK = clip('floki-tap-wink')

type FlokiStageProps = {
  /** Saludo de la hora, como `<h1>`. */
  title: string
  date: string
  hour: number
  line: FlokiLine
  outfit: WolfOutfit
  /** Actividades del día, si las hay. */
  children?: ReactNode
}

/** Floki en Senda: comenta el día y responde cuando lo tocas. */
export function FlokiStage({
  title,
  date,
  hour,
  line,
  outfit,
  children,
}: FlokiStageProps) {
  const { t } = useTranslation()
  const feedback = useFeedback()
  const [taps, setTaps] = useState(0)
  const [winking, setWinking] = useState(false)
  const [answering, setAnswering] = useState<string | undefined>(undefined)

  // Si cambia el día (check-in, sesión), vuelve a su comentario.
  const said = answering === line.key && taps > 0
  const text = said
    ? t(FLOKI_TAP_KEYS[(taps - 1) % FLOKI_TAP_KEYS.length]!)
    : t(line.key, line.params)

  return (
    <div className="tone-mint block-tone relative overflow-hidden">
      <TundraScene night={hour >= 20 || hour < 6} />
      <header className="relative px-5 pt-4">
        <p className="text-sm font-medium first-letter:uppercase">{date}</p>
        <h1 className="text-3xl leading-tight tracking-tight">{title}</h1>
        {children}
      </header>
      <div
        className={`relative flex items-center gap-1 pr-4 pb-1 ${openStage ? 'mt-1' : '-mt-3'}`}
      >
        <button
          type="button"
          aria-label={t('floki.greet')}
          onClick={() => {
            feedback({ sound: 'boop', haptic: true })
            setTaps(taps + 1)
            setAnswering(line.key)
            setWinking(true)
          }}
          className="-ml-1 w-42 shrink-0 rounded-3xl transition-transform active:scale-95"
        >
          <Floki
            take={taps}
            clip={winking ? WINK : line.tired ? TIRED : REBEL}
            onEnd={() => setWinking(false)}
            outfit={outfit}
            className="w-full"
          />
        </button>
        <div className="min-w-0 flex-1">
          <FlokiBubble onTone>{text}</FlokiBubble>
        </div>
      </div>
    </div>
  )
}
