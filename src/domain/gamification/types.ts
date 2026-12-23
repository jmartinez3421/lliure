import type { BodyRegion } from '../shared/taxonomy'

/** Huecos del cuerpo de Floki donde se equipa un accesorio. */
export type CosmeticSlot = 'neck' | 'head' | 'aura' | 'mat'

/**
 * Lo único que se guarda del juego: decisiones del usuario. XP, nivel, racha e
 * insignias se derivan del historial. El `id` es estable para que recoger,
 * comprar o importar dos veces no duplique nada.
 */
export type GamificationEvent =
  | { id: string; kind: 'quest'; at: string; crystals: number }
  | { id: string; kind: 'purchase'; at: string; itemId: string; cost: number }
  | {
      id: string
      kind: 'equip'
      at: string
      slot: CosmeticSlot
      /** Ausente = hueco vacío. */
      itemId?: string
    }

/** Regiones de un ejercicio; el catálogo se inyecta desde fuera del dominio. */
export type RegionsOf = (exerciseId: string) => readonly BodyRegion[]
