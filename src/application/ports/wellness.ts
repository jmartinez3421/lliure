import type {
  PersistedWellness,
  WellnessSessionLog,
} from '@/domain/wellness/types'

/** Prácticas de Calma, completas o parciales. */
export interface WellnessRepository {
  listSessions(): Promise<WellnessSessionLog[]>
  saveSession(session: WellnessSessionLog): Promise<void>
  clearSessions(): Promise<void>
}

/** Práctica de Calma en curso, restaurable tras un cierre. */
export interface ActiveWellnessStore {
  load(): Promise<PersistedWellness | undefined>
  save(snapshot: PersistedWellness): Promise<void>
  clear(): Promise<void>
}
