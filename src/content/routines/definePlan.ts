import type { Prescription } from '../../domain/exercise/types'
import type {
  RoutineItem,
  RoutineTemplate,
  RoutineKind,
} from '../../domain/routine/types'
import type {
  EvidenceLevel,
  BodyRegion,
  Equipment,
  Timing,
} from '../../domain/shared/taxonomy'
import type {
  LocalizedList,
  LocalizedText,
} from '../../domain/shared/localized'

type Trio = { es: string; ca: string; en: string }

export type PlanItemSeed =
  | { ref: string; prescription: Prescription; note?: Trio }
  | { label: Trio; note: Trio; prescription?: Prescription }

export type PlanSeed = {
  id: string
  name: Trio
  summary: Trio
  kind: RoutineKind
  regions: BodyRegion[]
  timing: Timing[]
  estimatedMinutes: number
  equipment?: Equipment[]
  items: PlanItemSeed[]
  safetyNotes: Trio
  evidenceLevel?: EvidenceLevel
}

function listNote(value: Trio): LocalizedList {
  return { es: [value.es], ca: [value.ca], en: [value.en] }
}

/**
 * Constructor de plantillas de plan. Mantiene el contenido legible y garantiza
 * los campos que el validador exige (es/ca/en, notas de seguridad, dosis).
 */
export function definePlan(seed: PlanSeed): RoutineTemplate {
  const items: RoutineItem[] = seed.items.map((item) => {
    if ('ref' in item) {
      return {
        kind: 'exercise',
        exerciseId: item.ref,
        prescription: item.prescription,
        note: item.note ? toText(item.note) : undefined,
      }
    }
    return {
      kind: 'label',
      label: toText(item.label),
      note: toText(item.note),
      prescription: item.prescription,
    }
  })

  return {
    id: seed.id,
    slug: seed.id,
    version: 1,
    name: toText(seed.name),
    summary: toText(seed.summary),
    kind: seed.kind,
    regions: seed.regions,
    timing: seed.timing,
    estimatedMinutes: seed.estimatedMinutes,
    equipment: seed.equipment ?? ['none'],
    items,
    evidence: [{ level: seed.evidenceLevel ?? 'expert-practice' }],
    safetyNotes: listNote(seed.safetyNotes),
  }
}

function toText(value: Trio): LocalizedText {
  return { es: value.es, ca: value.ca, en: value.en }
}
