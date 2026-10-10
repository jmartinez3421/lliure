import type { EvidenceReference } from '../shared/evidence'
import type { LocalizedList, LocalizedText } from '../shared/localized'
import type { BodyRegion, SportId } from '../shared/taxonomy'
import type { MovementCapacity } from '../sports/types'

export type AssessmentUnit = 'cm' | 'degrees' | 'seconds' | 'score'

export type AssessmentSideMode = 'none' | 'both'

export type AssessmentProtocol = {
  id: string
  slug: string
  version: number
  name: LocalizedText
  summary: LocalizedText
  unit: AssessmentUnit
  sides: AssessmentSideMode
  instructions: LocalizedList
  evidence: EvidenceReference[]
  /** Regiones que observa (para clasificar y sugerir). */
  regions?: BodyRegion[]
  /** Capacidades que observa. */
  capacities?: MovementCapacity[]
  /** Deportes para los que es relevante. */
  sports?: SportId[]
}

export type AssessmentResult = {
  id: string
  protocolId: string
  protocolVersion: number
  performedAt: string
  side?: 'left' | 'right'
  value: number
  unit: AssessmentUnit
  pain: number
  warmedUp: boolean
  notes?: string
}
