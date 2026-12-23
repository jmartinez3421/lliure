import type { Exercise, Prescription } from '../../domain/exercise/types'
import type { LocalizedText } from '../../domain/shared/localized'
import type {
  BodyRegion,
  Equipment,
  EvidenceLevel,
  Goal,
  Method,
  Movement,
  Sport,
  Timing,
} from '../../domain/shared/taxonomy'
import type {
  MovementAction,
  MovementCapacity,
  SessionPhase,
} from '../../domain/sports/types'

/**
 * Constructor compacto de ejercicios para mantener legible el contenido.
 * Aplica defaults seguros y garantiza que los campos que el validador exige
 * (es/ca/en, instrucciones, dosis) estén siempre presentes.
 */
type Trio = { es: string; ca: string; en: string }
type ListTrio = {
  es: string | string[]
  ca: string | string[]
  en: string | string[]
}

/**
 * Señales de parada. Si solo se indica el texto en español, el constructor
 * rellena ca/en con una señal genérica segura en lugar de dejar el campo vacío.
 */
type StopSignalsInput = ListTrio | { es: string | string[] }

export type ExerciseSeed = {
  id: string
  name: Trio
  summary: Trio
  instructions: ListTrio
  cues: ListTrio
  mistakes: ListTrio
  stopSignals: StopSignalsInput
  regions: BodyRegion[]
  methods: Method[]
  goals?: Goal[]
  sports?: Sport[]
  timing?: Timing[]
  equipment?: Equipment[]
  movements?: Movement[]
  capacities?: MovementCapacity[]
  actions?: MovementAction[]
  phases?: SessionPhase[]
  prescription: Prescription
  regressions?: string[]
  progressions?: string[]
  alternatives?: string[]
  duplicateOf?: string
  unilateral?: boolean
  impact?: Exercise['impact']
  complexity?: Exercise['complexity']
  evidenceLevel?: EvidenceLevel
  sourceId?: string
  evidenceNote?: Trio
  contraindicationTags?: string[]
  aliases?: string[]
}

function toList(value: string | string[]): string[] {
  return Array.isArray(value) ? value : [value]
}

function toText(value: Trio): LocalizedText {
  return { es: value.es, ca: value.ca, en: value.en }
}

const GENERIC_STOP_SIGNALS: { ca: string[]; en: string[] } = {
  ca: ['Atura’t si notes dolor agut o creixent.'],
  en: ['Stop if you feel sharp or worsening pain.'],
}

function toStopSignals(value: StopSignalsInput): {
  es: string[]
  ca: string[]
  en: string[]
} {
  const partial = value as { ca?: string | string[]; en?: string | string[] }
  return {
    es: toList(value.es),
    ca: partial.ca ? toList(partial.ca) : GENERIC_STOP_SIGNALS.ca,
    en: partial.en ? toList(partial.en) : GENERIC_STOP_SIGNALS.en,
  }
}

export function defineExercise(seed: ExerciseSeed): Exercise {
  return {
    id: seed.id,
    slug: seed.id,
    version: 1,
    name: toText(seed.name),
    aliases: seed.aliases ?? [],
    summary: toText(seed.summary),
    regions: seed.regions,
    movements: seed.movements ?? [],
    methods: seed.methods,
    goals: seed.goals ?? [],
    sports: seed.sports ?? ['general'],
    timing: seed.timing ?? ['dedicated'],
    equipment: seed.equipment ?? ['none'],
    capacities: seed.capacities,
    actions: seed.actions,
    phases: seed.phases,
    unilateral: seed.unilateral,
    impact: seed.impact,
    complexity: seed.complexity,
    alternatives: seed.alternatives,
    duplicateOf: seed.duplicateOf,
    instructions: {
      es: toList(seed.instructions.es),
      ca: toList(seed.instructions.ca),
      en: toList(seed.instructions.en),
    },
    cues: {
      es: toList(seed.cues.es),
      ca: toList(seed.cues.ca),
      en: toList(seed.cues.en),
    },
    commonMistakes: {
      es: toList(seed.mistakes.es),
      ca: toList(seed.mistakes.ca),
      en: toList(seed.mistakes.en),
    },
    regressions: seed.regressions ?? [],
    progressions: seed.progressions ?? [],
    stopSignals: toStopSignals(seed.stopSignals),
    contraindicationTags: seed.contraindicationTags ?? [],
    defaultPrescription: seed.prescription,
    evidence: [
      {
        level: seed.evidenceLevel ?? 'expert-practice',
        sourceId: seed.sourceId,
        note: seed.evidenceNote ? toText(seed.evidenceNote) : undefined,
      },
    ],
    media: [],
  }
}

type RpeRange = [number, number]

export function reps(
  sets: number,
  value: number,
  perSide = true,
  restSeconds = 15,
  targetRpe: RpeRange = [2, 4],
): Prescription {
  return {
    mode: 'reps',
    sets,
    value,
    unit: 'reps',
    perSide,
    restSeconds,
    targetRpe,
  }
}

export function hold(
  sets: number,
  seconds: number,
  perSide = true,
  restSeconds = 15,
  targetRpe: RpeRange = [2, 4],
): Prescription {
  return {
    mode: 'duration',
    sets,
    value: seconds,
    unit: 'seconds',
    perSide,
    restSeconds,
    targetRpe,
  }
}

export function breaths(
  sets: number,
  value: number,
  restSeconds?: number,
): Prescription {
  return {
    mode: 'breaths',
    sets,
    value,
    unit: 'breaths',
    perSide: false,
    ...(restSeconds === undefined ? {} : { restSeconds }),
  }
}
