import { Button } from '@heroui/react'
import type { ComponentProps } from 'react'
import { useFeedback } from '@/hooks/useFeedback'
import type { SoundName } from '@/infrastructure/audio/gameAudio'

type TactileButtonProps = Omit<ComponentProps<typeof Button>, 'className'> & {
  className?: string
  /** Efecto al pulsar; por defecto, un toque corto. */
  sound?: SoundName
}

/** Acción principal con relieve: baja al pulsarla, suena y vibra. */
export function TactileButton({
  className = '',
  sound = 'tap',
  onPress,
  ...props
}: TactileButtonProps) {
  const feedback = useFeedback()
  return (
    <Button
      {...props}
      className={`tactile min-h-12 rounded-2xl ${className}`}
      onPress={(event) => {
        feedback({ sound, haptic: true })
        onPress?.(event)
      }}
    />
  )
}
