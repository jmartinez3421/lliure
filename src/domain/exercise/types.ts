import type { EvidenceReference } from '../shared/evidence'
import type { LocalizedList, LocalizedText } from '../shared/localized'
import type {
  BodyRegion,
  Equipment,
  Goal,
  Method,
  Movement,
  Sport,
  Timing,
} from '../shared/taxonomy'

export type PrescriptionMode = 'reps' | 'duration' | 'breaths' | 'distance'

export type PrescriptionUnit = 'reps' | 'seconds' | 'breaths' | 'meters'

export type Prescription = {
  mode: PrescriptionMode
  sets: number
  value: number
  unit: PrescriptionUnit
  perSide: boolean
  restSeconds?: number
  tempo?: string
  targetRpe?: [number, number]
}

export type MediaAsset = {
  type: 'video' | 'image'
  url: string
  alt?: LocalizedText
}

export type ExternalResourceType =
  | 'video'
  | 'playlist'
  | 'article'
  | 'exercise-page'
  | 'exercise-category'
  | 'hospital-patient-info'
  | 'pdf-handout'

export type ExternalResourceStatus = 'validated' | 'candidate' | 'needs-review'

/** Enlace a un recurso externo (se enlaza, no se redistribuye). */
export type ExternalResource = {
  url: string
  source: string
  type: ExternalResourceType
  status: ExternalResourceStatus
  note?: LocalizedText
}

export type Exercise = {
  id: string
  slug: string
  version: number
  name: LocalizedText
  aliases: string[]
  summary: LocalizedText
  regions: BodyRegion[]
  movements: Movement[]
  methods: Method[]
  goals: Goal[]
  sports: Sport[]
  timing: Timing[]
  equipment: Equipment[]
  instructions: LocalizedList
  cues: LocalizedList
  commonMistakes: LocalizedList
  /** Ids de ejercicios más fáciles. */
  regressions: string[]
  /** Ids de ejercicios más exigentes. */
  progressions: string[]
  stopSignals: LocalizedList
  contraindicationTags: string[]
  defaultPrescription: Prescription
  evidence: EvidenceReference[]
  media: MediaAsset[]
  /** Enlaces externos (se abren fuera de la app). */
  externalResources?: ExternalResource[]
}
