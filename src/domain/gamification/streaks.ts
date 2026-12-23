import { dayKey } from '../session/checkin'

export const MAX_SHIELDS = 2
/** Todo el mundo empieza con un escudo. */
export const INITIAL_SHIELDS = 1

export type ProtectedStreak = {
  days: number
  best: number
  shields: number
  activeToday: boolean
  /** Ayer se gastó un escudo: Floki lo cuenta en Senda. */
  shieldUsedYesterday: boolean
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Racha diaria con Escudos de Escarcha. Recorre el calendario día a día: cada
 * día sin práctica gasta un escudo si hay racha que salvar; sin escudos, la
 * racha vuelve a empezar. Hoy nunca cuenta como fallado. Una compra solo
 * protege desde el día en que se hace.
 */
export function protectedStreak(
  activeDays: Iterable<string>,
  shieldPurchaseDays: string[],
  now: Date,
): ProtectedStreak {
  const today = dayKey(now)
  const valid = (key: string) => DAY_KEY.test(key) && key <= today
  const active = new Set([...activeDays].filter(valid))
  const purchases = shieldPurchaseDays.filter(valid)

  let shields = INITIAL_SHIELDS
  let days = 0
  let best = 0
  let shieldUsedYesterday = false

  const first = [...active, ...purchases].sort()[0]
  if (first) {
    // A mediodía, para que los cambios de hora no salten ni repitan un día.
    const cursor = new Date(`${first}T12:00:00`)
    for (
      let key = first;
      key <= today;
      cursor.setDate(cursor.getDate() + 1), key = dayKey(cursor)
    ) {
      const bought = purchases.filter((day) => day === key).length
      shields = Math.min(MAX_SHIELDS, shields + bought)
      shieldUsedYesterday = key === today ? shieldUsedYesterday : false
      if (active.has(key)) {
        days += 1
        best = Math.max(best, days)
      } else if (key !== today && days > 0) {
        if (shields > 0) {
          shields -= 1
          shieldUsedYesterday = true
        } else {
          days = 0
        }
      }
    }
  }

  return {
    days,
    best,
    shields,
    activeToday: active.has(today),
    shieldUsedYesterday,
  }
}
