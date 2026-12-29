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
import type { MobilityTag } from './mobility'
import type {
  MovementAction,
  MovementCapacity,
  SessionPhase,
} from '../sports/types'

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
  /** Capacidades de movimiento que trabaja (modelo V2, opcional). */
  capacities?: MovementCapacity[]
  /** Acciones dominantes implicadas (modelo V2, opcional). */
  actions?: MovementAction[]
  /** Fases de sesión en las que encaja (RAMP, principal, vuelta a la calma). */
  phases?: SessionPhase[]
  /** Se ejecuta por lado de forma natural. */
  unilateral?: boolean
  /** Impacto articular/balístico (0 = ninguno). */
  impact?: 'none' | 'low' | 'moderate' | 'high'
  /** Complejidad coordinativa (1 sencillo – 5 avanzado). */
  complexity?: 1 | 2 | 3 | 4 | 5
  /** Ids de ejercicios alternativos equivalentes. */
  alternatives?: string[]
  /**
   * Id del ejercicio canónico del que este es una variante/duplicado
   * documentado. Cuando existe, la biblioteca no lo muestra por separado, pero
   * sigue resolviéndose por id/slug (rutinas y logs antiguos no se rompen).
   */
  duplicateOf?: string
  /** Si falta, no entra en las sesiones diarias de movilidad. */
  mobility?: MobilityTag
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
