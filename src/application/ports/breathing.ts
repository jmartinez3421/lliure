import type {
  BreathingSessionLog,
  CustomBreathingPreset,
  PersistedBreathing,
} from '@/domain/breathing/types'

/** Presets personalizados y sesiones de respiración (completas o parciales). */
export interface BreathingRepository {
  listPresets(): Promise<CustomBreathingPreset[]>
  savePreset(preset: CustomBreathingPreset): Promise<void>
  deletePreset(id: string): Promise<void>
  listSessions(): Promise<BreathingSessionLog[]>
  saveSession(session: BreathingSessionLog): Promise<void>
  removeSession(id: string): Promise<void>
  clearSessions(): Promise<void>
}

/** Snapshot de una respiración activa, restaurable tras cierre/background. */
export interface ActiveBreathingStore {
  load(): Promise<PersistedBreathing | undefined>
  save(snapshot: PersistedBreathing): Promise<void>
  clear(): Promise<void>
}
