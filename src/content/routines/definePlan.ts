import type { Prescription } from '../../domain/exercise/types'
import type {
  RoutineItem,
  RoutineLevel,
  RoutineTemplate,
  RoutineKind,
} from '../../domain/routine/types'
import type { SessionPhase } from '../../domain/sports/types'
import type {
  EvidenceLevel,
  BodyRegion,
  Equipment,
  Goal,
  Timing,
} from '../../domain/shared/taxonomy'
import type {
  LocalizedList,
  LocalizedText,
} from '../../domain/shared/localized'

type Trio = { es: string; ca: string; en: string }

export type PlanItemSeed =
  | {
      ref: string
      prescription: Prescription
      note?: Trio
      phase?: SessionPhase
    }
  | {
      label: Trio
      note: Trio
      prescription?: Prescription
      phase?: SessionPhase
      demo: string
    }

export type PlanSeed = {
  id: string
  /** Sube al cambiar los items de una rutina publicada (por defecto, 1). */
  version?: number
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
  goal?: Goal
  level?: RoutineLevel
}

function listNote(value: Trio): LocalizedList {
  return { es: [value.es], ca: [value.ca], en: [value.en] }
}

/** Traduce la forma compacta de los items a la del dominio. */
export function routineItems(seeds: PlanItemSeed[]): RoutineItem[] {
  return seeds.map((item) => {
    if ('ref' in item) {
      return {
        kind: 'exercise',
        exerciseId: item.ref,
        prescription: item.prescription,
        note: item.note ? toText(item.note) : undefined,
        phase: item.phase,
      }
    }
    return {
      kind: 'label',
      label: toText(item.label),
      note: toText(item.note),
      prescription: item.prescription,
      phase: item.phase,
      demo: item.demo,
    }
  })
}

/**
 * Constructor de plantillas de plan. Mantiene el contenido legible y garantiza
 * los campos que el validador exige (es/ca/en, notas de seguridad, dosis).
 */
export function definePlan(seed: PlanSeed): RoutineTemplate {
  return {
    id: seed.id,
    slug: seed.id,
    version: seed.version ?? 1,
    name: toText(seed.name),
    summary: toText(seed.summary),
    kind: seed.kind,
    regions: seed.regions,
    timing: seed.timing,
    estimatedMinutes: seed.estimatedMinutes,
    equipment: seed.equipment ?? ['none'],
    items: routineItems(seed.items),
    evidence: [{ level: seed.evidenceLevel ?? 'expert-practice' }],
    safetyNotes: listNote(seed.safetyNotes),
    goal: seed.goal,
    level: seed.level,
  }
}

function toText(value: Trio): LocalizedText {
  return { es: value.es, ca: value.ca, en: value.en }
}
