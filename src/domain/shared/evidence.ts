import type { LocalizedText } from './localized'
import type { EvidenceLevel } from './taxonomy'

/**
 * Referencia de evidencia de un ejercicio o rutina. `level` es obligatorio;
 * `sourceId` solo se usa si la fuente está registrada en `content/sources`.
 */
export type EvidenceReference = {
  level: EvidenceLevel
  sourceId?: string
  note?: LocalizedText
}
