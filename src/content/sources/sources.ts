import type { LocalizedText } from '../../domain/shared/localized'

/**
 * Registro de fuentes bibliográficas. La guía cita referencias por número, no
 * con su ficha completa, así que no se inventan datos: el registro empieza
 * vacío y `content:validate` exige que cualquier `sourceId` referenciado exista.
 */
export type Source = {
  id: string
  label: LocalizedText
  url?: string
}

export const sources: Source[] = []
