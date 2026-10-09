import type { EvidenceReference } from '../shared/evidence'
import type { LocalizedList, LocalizedText } from '../shared/localized'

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
