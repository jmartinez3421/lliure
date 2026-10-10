import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'

/** Presets personalizados y sesiones de respiración (completas o parciales). */
export interface BreathingRepository {
  listPresets(): Promise<CustomBreathingPreset[]>
  savePreset(preset: CustomBreathingPreset): Promise<void>
  deletePreset(id: string): Promise<void>
  listSessions(): Promise<BreathingSessionLog[]>
  saveSession(session: BreathingSessionLog): Promise<void>
  removeSession(id: string): Promise<void>
}
