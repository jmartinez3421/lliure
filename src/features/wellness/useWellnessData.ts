import { useCallback, useEffect, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import type { CustomBreathingPreset } from '@/domain/breathing/types'
import { calmLogs } from '@/domain/wellness/logs'
import type {
  PersistedWellness,
  WellnessSessionLog,
} from '@/domain/wellness/types'

/** Historial de Calma (antiguo y nuevo), presets propios y práctica a medias. */
export function useWellnessData() {
  const repositories = useRepositoriesOrNull()
  const [sessions, setSessions] = useState<WellnessSessionLog[]>([])
  const [presets, setPresets] = useState<CustomBreathingPreset[]>([])
  const [active, setActive] = useState<PersistedWellness | undefined>(undefined)

  const reload = useCallback(
    () =>
      repositories
        ? Promise.all([
            repositories.breathing.listSessions().catch(() => []),
            repositories.wellness.listSessions().catch(() => []),
            repositories.breathing.listPresets().catch(() => []),
            repositories.activeWellness.load().catch(() => undefined),
          ]).then(([breathing, wellness, savedPresets, snapshot]) => {
            setSessions(calmLogs(breathing, wellness))
            setPresets(savedPresets)
            setActive(snapshot)
          })
        : Promise.resolve(),
    [repositories],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  const savePreset = useCallback(
    async (preset: CustomBreathingPreset) => {
      await repositories?.breathing.savePreset(preset).catch(() => undefined)
      await reload()
    },
    [repositories, reload],
  )
  const deletePreset = useCallback(
    async (id: string) => {
      await repositories?.breathing.deletePreset(id).catch(() => undefined)
      await reload()
    },
    [repositories, reload],
  )
  const discardActive = useCallback(async () => {
    await repositories?.activeWellness.clear().catch(() => undefined)
    setActive(undefined)
  }, [repositories])

  return { sessions, presets, active, savePreset, deletePreset, discardActive }
}
