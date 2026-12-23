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
  size,
  onPress,
  ...props
}: TactileButtonProps) {
  const feedback = useFeedback()
  return (
    <Button
      {...props}
      size={size}
      className={`${size === 'sm' ? 'min-h-12' : 'min-h-14 text-lg'} ${className}`}
      onPress={(event) => {
        feedback({ sound, haptic: true })
        onPress?.(event)
      }}
    />
  )
}
