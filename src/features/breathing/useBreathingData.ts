import { useCallback, useEffect, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'

/**
 * Carga presets personalizados y sesiones de respiración, y expone las
 * mutaciones necesarias para la pantalla. Tolerante a la ausencia de IndexedDB.
 */
export function useBreathingData() {
  const repositories = useRepositoriesOrNull()
  const [sessions, setSessions] = useState<BreathingSessionLog[]>([])
  const [presets, setPresets] = useState<CustomBreathingPreset[]>([])
  const [loaded, setLoaded] = useState(repositories === undefined)

  const reload = useCallback(() => {
    if (!repositories) return
    Promise.all([
      repositories.breathing.listSessions().catch(() => []),
      repositories.breathing.listPresets().catch(() => []),
    ]).then(([loadedSessions, loadedPresets]) => {
      setSessions(loadedSessions)
      setPresets(loadedPresets)
      setLoaded(true)
    })
  }, [repositories])

  useEffect(() => {
    reload()
  }, [reload])

  const savePreset = useCallback(
    async (preset: CustomBreathingPreset) => {
      await repositories?.breathing.savePreset(preset).catch(() => undefined)
      reload()
    },
    [repositories, reload],
  )

  const deletePreset = useCallback(
    async (id: string) => {
      await repositories?.breathing.deletePreset(id).catch(() => undefined)
      reload()
    },
    [repositories, reload],
  )

  const removeSession = useCallback(
    async (id: string) => {
      await repositories?.breathing.removeSession(id).catch(() => undefined)
      reload()
    },
    [repositories, reload],
  )

  return {
    sessions,
    presets,
    loaded,
    reload,
    savePreset,
    deletePreset,
    removeSession,
  }
}
