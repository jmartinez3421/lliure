import type { GamificationEvent } from '@/domain/gamification'

/** Decisiones del juego. Guardar un `id` existente lo sustituye. */
export interface GamificationRepository {
  list(): Promise<GamificationEvent[]>
  save(event: GamificationEvent): Promise<void>
  clear(): Promise<void>
}
