import type { Restriction } from '@/domain/profile/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'

/** Restricción temporal anonimizada por región (filtro duro del motor). */
export function makeRestriction(over: Partial<Restriction> = {}): Restriction {
  return {
    id: 'fx-restriction',
    region: 'shoulder-scapula',
    reason: 'Molestia al cargar (no clínica)',
    until: '2026-01-22T00:00:00.000Z',
    ...over,
  }
}

export function restrictionFor(region: BodyRegion): Restriction {
  return makeRestriction({ id: `fx-restriction-${region}`, region })
}
