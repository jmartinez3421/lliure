import { MAX_SHIELDS } from './streaks'
import type { CosmeticSlot, GamificationEvent } from './types'

export type ArmoryItem = {
  id: string
  nameKey: string
  cost: number
  /** Hueco del accesorio; el escudo no se equipa. */
  slot?: CosmeticSlot
}

export const SHIELD_ID = 'frost-shield'

/** Todo se paga con cristales: nunca con dinero. */
export const ARMORY: readonly ArmoryItem[] = [
  {
    id: SHIELD_ID,
    nameKey: 'gamification.armory.items.frost-shield',
    cost: 40,
  },
  {
    id: 'red-bandana',
    nameKey: 'gamification.armory.items.red-bandana',
    cost: 60,
    slot: 'neck',
  },
  {
    id: 'rebel-headband',
    nameKey: 'gamification.armory.items.rebel-headband',
    cost: 60,
    slot: 'head',
  },
  {
    id: 'blizzard-goggles',
    nameKey: 'gamification.armory.items.blizzard-goggles',
    cost: 120,
    slot: 'head',
  },
  {
    id: 'golden-mat',
    nameKey: 'gamification.armory.items.golden-mat',
    cost: 150,
    slot: 'mat',
  },
  {
    id: 'aurora-aura',
    nameKey: 'gamification.armory.items.aurora-aura',
    cost: 200,
    slot: 'aura',
  },
]

const amount = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0

/** Cristales disponibles: lo recogido menos lo gastado. */
export function crystalBalance(events: GamificationEvent[]): number {
  const total = events.reduce((sum, event) => {
    if (event.kind === 'quest') return sum + amount(event.crystals)
    if (event.kind === 'purchase') return sum - amount(event.cost)
    return sum
  }, 0)
  return Math.max(0, total)
}

/** Accesorios comprados, sin contar escudos. */
export function ownedItems(events: GamificationEvent[]): string[] {
  const bought = new Set(
    events.flatMap((event) =>
      event.kind === 'purchase' ? [event.itemId] : [],
    ),
  )
  return ARMORY.filter((item) => item.slot && bought.has(item.id)).map(
    (item) => item.id,
  )
}

export type PurchaseResult =
  { ok: true; event: GamificationEvent } | { ok: false; reasonKey: string }

export function planPurchase(input: {
  itemId: string
  events: GamificationEvent[]
  /** Escudos disponibles ahora. */
  shields: number
  at: string
  /** Distingue recargas de escudo; los accesorios se compran una vez. */
  purchaseId: string
}): PurchaseResult {
  const item = ARMORY.find((candidate) => candidate.id === input.itemId)
  if (!item) {
    return { ok: false, reasonKey: 'gamification.armory.error.unknown' }
  }
  if (item.slot && ownedItems(input.events).includes(item.id)) {
    return { ok: false, reasonKey: 'gamification.armory.error.owned' }
  }
  if (item.id === SHIELD_ID && input.shields >= MAX_SHIELDS) {
    return { ok: false, reasonKey: 'gamification.armory.error.shieldsFull' }
  }
  if (crystalBalance(input.events) < item.cost) {
    return { ok: false, reasonKey: 'gamification.armory.error.crystals' }
  }
  return {
    ok: true,
    event: {
      id: item.slot
        ? `purchase:${item.id}`
        : `purchase:${item.id}:${input.purchaseId}`,
      kind: 'purchase',
      at: input.at,
      itemId: item.id,
      cost: item.cost,
    },
  }
}

function fits(
  slot: CosmeticSlot,
  itemId: string,
  events: GamificationEvent[],
): boolean {
  return (
    ownedItems(events).includes(itemId) &&
    ARMORY.some((item) => item.id === itemId && item.slot === slot)
  )
}

/** Equipa (o vacía, sin `itemId`) un hueco; `undefined` si no corresponde. */
export function planEquip(
  slot: CosmeticSlot,
  itemId: string | undefined,
  events: GamificationEvent[],
  at: string,
): GamificationEvent | undefined {
  if (itemId !== undefined && !fits(slot, itemId, events)) return undefined
  return { id: `equip:${slot}`, kind: 'equip', at, slot, itemId }
}

export function equippedItems(
  events: GamificationEvent[],
): Partial<Record<CosmeticSlot, string>> {
  const equipped: Partial<Record<CosmeticSlot, string>> = {}
  for (const event of events) {
    if (event.kind !== 'equip') continue
    delete equipped[event.slot]
    if (event.itemId && fits(event.slot, event.itemId, events)) {
      equipped[event.slot] = event.itemId
    }
  }
  return equipped
}
