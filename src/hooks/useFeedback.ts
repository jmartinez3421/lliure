import { useCallback, useContext, useEffect, useRef } from 'react'
import { PersistenceContext } from '@/app/providers/persistence'
import type { AppSettings } from '@/domain/profile/types'
import { playSound, type SoundName } from '@/infrastructure/audio/gameAudio'
import { vibrate } from '@/infrastructure/haptics'

const TAP_MS = 12

type Feedback = {
  sound?: SoundName
  /** Milisegundos de vibración; `true` para un toque corto. */
  haptic?: number | true
}

/**
 * Sonido y vibración según los ajustes del usuario. Espera a conocerlos, así
 * nada suena por error en quien los tiene desactivados.
 */
export function useFeedback(): (feedback: Feedback) => void {
  // Tolerante: también funciona fuera del proveedor.
  const repositories = useContext(PersistenceContext)?.repositories
  const settings = useRef<Promise<AppSettings | undefined>>(
    Promise.resolve(undefined),
  )

  useEffect(() => {
    settings.current = repositories
      ? repositories.settings.get().catch(() => undefined)
      : Promise.resolve(undefined)
  }, [repositories])

  return useCallback(({ sound, haptic }) => {
    void settings.current.then((current) => {
      // Sin ajustes guardados, ambos van activados por defecto.
      if (haptic && (current?.haptics ?? true)) {
        vibrate(haptic === true ? TAP_MS : haptic)
      }
      if (sound && (current?.sound ?? true)) playSound(sound)
    })
  }, [])
}
