import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlokiBubble } from '@/components/gamification/FlokiBubble'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { FLOKI_TAP_KEYS, type FlokiLine } from '@/domain/gamification'
import type { WolfOutfit } from '@/domain/mascot/types'
import { useFeedback } from '@/hooks/useFeedback'

const clip = (id: string) => WOLF_CLIPS.find((item) => item.id === id)!
const REBEL = clip('floki-idle-rebel')
const TIRED = clip('floki-idle-tired')
const WINK = clip('floki-tap-wink')

type FlokiStageProps = {
  line: FlokiLine
  outfit: WolfOutfit
}

/** Floki en Senda: comenta el día y responde cuando lo tocas. */
export function FlokiStage({ line, outfit }: FlokiStageProps) {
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
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={t('floki.greet')}
        onClick={() => {
          feedback({ sound: 'boop', haptic: true })
          setTaps(taps + 1)
          setAnswering(line.key)
          setWinking(true)
        }}
        className="-ml-3 w-40 shrink-0 rounded-3xl"
      >
        <WolfAnimation
          key={winking ? `wink-${taps}` : 'idle'}
          clip={winking ? WINK : line.tired ? TIRED : REBEL}
          onEnd={() => setWinking(false)}
          outfit={outfit}
          className="w-full"
        />
      </button>
      <div className="min-w-0 flex-1">
        <FlokiBubble>{text}</FlokiBubble>
      </div>
    </div>
  )
}
