import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'

/**
 * Presets propios y el historial de respiración anterior a la 2.0. Las prácticas
 * nuevas se guardan con `WellnessRepository`.
 */
export interface BreathingRepository {
  listPresets(): Promise<CustomBreathingPreset[]>
  savePreset(preset: CustomBreathingPreset): Promise<void>
  deletePreset(id: string): Promise<void>
  listSessions(): Promise<BreathingSessionLog[]>
  saveSession(session: BreathingSessionLog): Promise<void>
  removeSession(id: string): Promise<void>
  clearSessions(): Promise<void>
}
