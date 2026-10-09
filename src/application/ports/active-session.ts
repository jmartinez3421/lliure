import type { PersistedPlayer } from '@/domain/session/player'

/** Persiste la sesión activa para restaurarla tras cierre o background. */
export interface ActiveSessionStore {
  load(): Promise<PersistedPlayer | undefined>
  save(snapshot: PersistedPlayer): Promise<void>
  clear(): Promise<void>
}
