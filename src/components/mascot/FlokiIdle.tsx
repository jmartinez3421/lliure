import { WOLF_CLIPS } from './clips'
import { Floki } from '@/components/mascot3d/Floki'

const CLIPS = {
  rebel: WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-rebel')!,
  tired: WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-tired')!,
  lotus: WOLF_CLIPS.find((clip) => clip.id === 'floki-meditate-lotus')!,
} as const

/** Floki decorativo: acompaña un texto que ya lo dice todo. */
export function FlokiIdle({
  mood = 'rebel',
  photo,
  className,
}: {
  mood?: keyof typeof CLIPS
  /** Sin movimiento: para tamaños pequeños. */
  photo?: boolean
  className?: string
}) {
  return <Floki clip={CLIPS[mood]} photo={photo} className={className} />
}
