import { WOLF_CLIPS } from './clips'
import { WolfAnimation } from './WolfAnimation'

const CLIPS = {
  rebel: WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-rebel')!,
  tired: WOLF_CLIPS.find((clip) => clip.id === 'floki-idle-tired')!,
  lotus: WOLF_CLIPS.find((clip) => clip.id === 'floki-meditate-lotus')!,
} as const

/** Floki decorativo: acompaña un texto que ya lo dice todo. */
export function FlokiIdle({
  mood = 'rebel',
  className,
}: {
  mood?: keyof typeof CLIPS
  className?: string
}) {
  return <WolfAnimation clip={CLIPS[mood]} className={className} />
}
