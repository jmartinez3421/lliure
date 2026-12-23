import { Button } from '@heroui/react'
import type { ComponentProps } from 'react'
import { useHapticTap } from '@/hooks/useHapticTap'

type TactileButtonProps = Omit<ComponentProps<typeof Button>, 'className'> & {
  className?: string
}

/** Acción principal con relieve: baja al pulsarla y vibra. */
export function TactileButton({
  className = '',
  onPress,
  ...props
}: TactileButtonProps) {
  const tap = useHapticTap()
  return (
    <Button
      {...props}
      className={`tactile min-h-12 rounded-2xl ${className}`}
      onPress={(event) => {
        tap()
        onPress?.(event)
      }}
    />
  )
}
