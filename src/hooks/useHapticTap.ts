import { useCallback, useContext, useEffect, useRef } from 'react'
import { PersistenceContext } from '@/app/providers/persistence'
import { vibrate } from '@/infrastructure/haptics'

const TAP_MS = 12

/** Vibración corta al pulsar; respeta el ajuste de háptica del usuario. */
export function useHapticTap(): () => void {
  // Tolerante: el botón también funciona fuera del proveedor.
  const repositories = useContext(PersistenceContext)?.repositories
  // Sin ajustes guardados, la háptica va activada por defecto.
  const enabled = useRef(true)

  useEffect(() => {
    let active = true
    repositories?.settings
      .get()
      .then((settings) => {
        if (active) enabled.current = settings?.haptics ?? true
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [repositories])

  return useCallback(() => {
    if (enabled.current) vibrate(TAP_MS)
  }, [])
}
