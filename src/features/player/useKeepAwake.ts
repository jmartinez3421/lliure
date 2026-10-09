import { useEffect } from 'react'
import { allowScreenOff, keepScreenOn } from '@/infrastructure/keep-awake'

/**
 * Mantiene la pantalla encendida mientras haya una sesión activa (en curso o
 * en pausa) y la libera al terminar, abandonar o desmontar. El plugin vuelve a
 * pedir el bloqueo al recuperar el foco en web, así que basta con
 * activar/desactivar.
 */
export function useKeepAwake(active: boolean): void {
  useEffect(() => {
    if (!active) return
    keepScreenOn()
    return () => allowScreenOff()
  }, [active])
}
