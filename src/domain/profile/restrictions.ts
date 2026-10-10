import type { Restriction, RestrictionStrategy } from './types'

/** Estrategia efectiva de una restricción (`avoid` por defecto). */
export function restrictionStrategy(
  restriction: Restriction,
): RestrictionStrategy {
  return restriction.strategy === 'reduce' ? 'reduce' : 'avoid'
}

/** ¿Sigue vigente la restricción en `now`? Sin `until` no caduca. */
export function isRestrictionActive(
  restriction: Restriction,
  now: Date,
): boolean {
  if (!restriction.until) return true
  const until = new Date(restriction.until).getTime()
  if (Number.isNaN(until)) return true
  return until > now.getTime()
}

/** Restricciones vigentes (descarta las caducadas). */
export function activeRestrictions(
  restrictions: Restriction[],
  now: Date,
): Restriction[] {
  return restrictions.filter((restriction) =>
    isRestrictionActive(restriction, now),
  )
}
