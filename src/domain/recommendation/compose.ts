import {
  POSTURES,
  type MobilityRole,
  type MobilityTag,
  type MobilityTarget,
} from '../exercise/mobility'
import { estimatePrescriptionSeconds } from '../exercise/prescription'
import type { Exercise, Prescription } from '../exercise/types'
import type { RoutineExerciseItem } from '../routine/types'
import type { TargetDose } from './dose'
import type { RecommendationPolicy } from './policy'
import { THEMES, type ThemeId } from './themes'

export type Candidate = { exercise: Exercise; score: number }

export function isImpact(exercise: Exercise): boolean {
  return exercise.impact === 'moderate' || exercise.impact === 'high'
}

/** Candidato que puede entrar en una sesión diaria. */
type Tagged = { exercise: Exercise; score: number; tag: MobilityTag }
type Choice = Tagged & { prescription: Prescription }

const tagged = (candidates: readonly Candidate[]): Tagged[] =>
  candidates.flatMap(({ exercise, score }) =>
    exercise.mobility ? [{ exercise, score, tag: exercise.mobility }] : [],
  )

/** Un hueco del guion: qué papel y en qué zona (la principal o la segunda). */
type Slot = readonly [role: MobilityRole, zone: 'main' | 'second']

/** Ganar rango en una zona, bajar el ritmo o preparar un deporte. */
export type SessionScript = 'range' | 'calm' | 'dynamic'

/**
 * Los guiones, por orden de importancia: con poco tiempo se queda el principio y
 * con más se completa. El orden en que se hacen lo decide `inOrder`.
 */
const SCRIPTS: Readonly<Record<SessionScript, readonly Slot[]>> = {
  // Entrar, ganar rango en la zona, usarlo y respirar.
  range: [
    ['open', 'main'],
    ['stretch', 'main'],
    ['stretch', 'main'],
    ['breathe', 'main'],
    ['stretch', 'main'],
    ['open', 'second'],
    ['active', 'main'],
    ['stretch', 'second'],
    ['open', 'main'],
    ['stretch', 'main'],
    ['stretch', 'second'],
    ['active', 'second'],
    ['stretch', 'main'],
    ['stretch', 'second'],
    ['open', 'second'],
    ['stretch', 'main'],
  ],
  // Bajar el ritmo: más postura, sin trabajo activo.
  calm: [
    ['stretch', 'main'],
    ['open', 'main'],
    ['stretch', 'main'],
    ['breathe', 'main'],
    ['stretch', 'main'],
    ['stretch', 'main'],
    ['open', 'main'],
    ['stretch', 'main'],
    ['stretch', 'main'],
    ['stretch', 'main'],
    ['open', 'main'],
    ['stretch', 'main'],
    ['stretch', 'main'],
  ],
  // Antes de hacer deporte: nada de posturas largas.
  dynamic: [
    ['open', 'main'],
    ['open', 'second'],
    ['active', 'main'],
    ['open', 'main'],
    ['active', 'second'],
    ['open', 'second'],
    ['open', 'main'],
    ['open', 'second'],
    ['active', 'main'],
    ['open', 'main'],
    ['open', 'second'],
    ['open', 'main'],
  ],
}

const ROLE_ORDER: Readonly<Record<MobilityRole, number>> = {
  open: 0,
  stretch: 1,
  active: 2,
  breathe: 3,
}

/** Primero se mueve y al final se respira; dentro, de pie hacia el suelo. */
const inOrder = (a: Choice, b: Choice) =>
  ROLE_ORDER[a.tag.role] - ROLE_ORDER[b.tag.role] ||
  POSTURES.indexOf(a.tag.posture) - POSTURES.indexOf(b.tag.posture)

const secondsOf = (choices: readonly Choice[]) =>
  choices.reduce(
    (total, { prescription }) =>
      total + estimatePrescriptionSeconds(prescription),
    0,
  )

const toItem = ({ exercise, prescription }: Choice): RoutineExerciseItem => ({
  kind: 'exercise',
  exerciseId: exercise.id,
  prescription,
})

/**
 * El mejor para un papel y unas zonas. Va primero lo que menos se ha trabajado
 * en la sesión y, a igualdad, lo que va más corto esta semana.
 */
function pick(
  pool: readonly Tagged[],
  chosen: readonly Choice[],
  role: MobilityRole,
  targets: readonly MobilityTarget[],
  week: TargetDose,
): Tagged | undefined {
  const used = (target: MobilityTarget) =>
    chosen.filter(({ tag }) => tag.role === role && tag.targets[0] === target)
      .length
  // Una sola respiración: es el cierre.
  if (role === 'breathe' && chosen.some(({ tag }) => tag.role === role)) {
    return undefined
  }
  let best: { item: Tagged; value: number } | undefined
  for (const item of pool) {
    if (item.tag.role !== role) continue
    if (chosen.some(({ exercise }) => exercise === item.exercise)) continue
    const [main, ...others] = item.tag.targets
    const share =
      main && targets.includes(main)
        ? 1
        : others.some((target) => targets.includes(target))
          ? 0.4
          : 0
    if (role !== 'breathe' && share === 0) continue
    const value =
      item.score +
      0.5 * share -
      (main
        ? 0.6 * used(main) + 0.2 * Math.min(1, (week.get(main) ?? 0) / 180)
        : 0)
    if (!best || value > best.value) best = { item, value }
  }
  return best?.item
}

/** Completa el tiempo: primero series y luego posturas algo más largas. */
function fill(
  choices: Choice[],
  enough: number,
  limit: number,
  maxSets: number,
  maxHold: number,
): void {
  const grow = (change: (choice: Choice) => Prescription | undefined) => {
    for (const choice of choices) {
      if (secondsOf(choices) >= enough) return
      const next = change(choice)
      if (!next) continue
      const extra =
        estimatePrescriptionSeconds(next) -
        estimatePrescriptionSeconds(choice.prescription)
      if (secondsOf(choices) + extra <= limit) choice.prescription = next
    }
  }
  const longer = ({ prescription, tag }: Choice) =>
    tag.role === 'stretch' && prescription.value < maxHold
      ? { ...prescription, value: Math.min(maxHold, prescription.value + 5) }
      : undefined
  const more = ({ prescription, tag }: Choice) =>
    tag.role !== 'breathe' && prescription.sets < maxSets
      ? { ...prescription, sets: prescription.sets + 1 }
      : undefined
  for (let round = 0; round < 3; round += 1) grow(longer)
  for (let round = 1; round < maxSets; round += 1) grow(more)
  for (let round = 0; round < 6; round += 1) grow(longer)
}

export type ComposeInput = {
  /** Candidatos seguros, con lo que conviene cada uno hoy. */
  candidates: readonly Candidate[]
  script: SessionScript
  main: ThemeId
  second: ThemeId
  targetSeconds: number
  /** Dosis del día de un ejercicio (nivel, precaución y descanso). */
  doseFor: (exercise: Exercise) => Prescription
  /** Con precaución no se completa el tiempo: la reducción es a propósito. */
  canGrow: boolean
  /** Una postura en contracción-relajación, si procede. */
  contractRelax: boolean
  week: TargetDose
  policy: RecommendationPolicy
}

/** Rellena el guion de la zona con los candidatos seguros hasta cubrir el tiempo. */
export function composeMobility(input: ComposeInput): RoutineExerciseItem[] {
  const { script, targetSeconds, doseFor, policy, week } = input
  const pool = tagged(input.candidates)
    .filter(({ tag }) => script !== 'dynamic' || tag.role !== 'stretch')
    // Si hoy toca PNF, que haya con qué hacerlo.
    .map((item) =>
      input.contractRelax && item.tag.contractRelax
        ? { ...item, score: item.score + policy.contractRelaxBonus }
        : item,
    )
  const zones = {
    main: THEMES[input.main].targets,
    second: THEMES[input.second].targets,
  }
  const limit = targetSeconds * policy.routineOverflowFactor
  const enough = targetSeconds * policy.routineFillFactor
  const choices: Choice[] = []
  const put = (item: Tagged | undefined) => {
    if (!item) return
    const prescription = doseFor(item.exercise)
    const seconds = estimatePrescriptionSeconds(prescription)
    const fits = secondsOf(choices) + seconds <= limit
    if (fits || choices.length < policy.minExercises) {
      choices.push({ ...item, prescription })
    }
  }

  for (const [role, zone] of SCRIPTS[script]) {
    if (role === 'breathe' && targetSeconds < policy.breatheMinutes * 60) {
      continue
    }
    if (choices.length >= policy.maxExercises) break
    if (choices.length >= policy.minExercises && secondsOf(choices) >= enough) {
      break
    }
    put(pick(pool, choices, role, zones[zone], week))
  }
  // Pocas opciones (material, restricciones): mejor otra zona que media sesión.
  const everywhere = Object.values(THEMES).flatMap(({ targets }) => targets)
  for (const role of ['open', 'stretch', 'active'] as const) {
    while (
      choices.length < policy.maxExercises &&
      (choices.length < policy.minExercises ||
        secondsOf(choices) < enough * policy.sparseFillFactor)
    ) {
      const before = choices.length
      put(pick(pool, choices, role, everywhere, week))
      if (choices.length === before) break
    }
  }

  if (input.canGrow) {
    fill(choices, enough, limit, policy.maxSets, policy.maxHoldSeconds)
  }
  const items = choices.sort(inOrder)
  const deep = input.contractRelax
    ? items.find(
        ({ tag }) =>
          tag.contractRelax && zones.main.includes(tag.targets[0] ?? 'neck'),
      )
    : undefined
  return items.map((choice) => {
    const item = toItem(choice)
    if (choice !== deep || !choice.tag.contractRelax) return item
    const { prescription } = choice
    return {
      ...item,
      note: choice.tag.contractRelax,
      // Tres rondas de empujar, soltar y entrar necesitan este tiempo.
      prescription: {
        ...prescription,
        value: Math.max(prescription.value, policy.contractRelaxSeconds),
      },
    }
  })
}

export type StretchInput = {
  candidates: readonly Candidate[]
  /** Lo que ya sale en la sesión de movilidad: aquí se busca otra cosa. */
  exclude: ReadonlySet<string>
  /** Zonas finas de más a menos urgente. */
  priorities: readonly MobilityTarget[]
  targetSeconds: number
  doseFor: (exercise: Exercise) => Prescription
  canGrow: boolean
  week: TargetDose
  policy: RecommendationPolicy
}

/**
 * Estiramientos del día: una postura por zona, de pie hacia el suelo, y
 * respiración para cerrar. Una serie larga de cada una.
 */
export function composeStretch(input: StretchInput): RoutineExerciseItem[] {
  const { targetSeconds, doseFor, policy, week } = input
  const all = tagged(input.candidates).filter(
    ({ tag }) => tag.role === 'stretch' || tag.role === 'breathe',
  )
  const fresh = all.filter(({ exercise }) => !input.exclude.has(exercise.id))
  const limit = targetSeconds * policy.routineOverflowFactor
  const enough = targetSeconds * policy.stretchFillFactor
  const choices: Choice[] = []
  const put = (item: Tagged | undefined) => {
    if (!item) return
    const prescription = { ...doseFor(item.exercise), sets: 1 }
    const seconds = estimatePrescriptionSeconds(prescription)
    const fits = secondsOf(choices) + seconds <= limit
    if (fits || choices.length < policy.minExercises) {
      choices.push({ ...item, prescription })
    }
  }
  put(pick(fresh, choices, 'breathe', [], week))
  // Primero, una por zona; si aún falta tiempo o material, lo que quede.
  for (const { pool, once } of [
    { pool: fresh, once: true },
    { pool: fresh, once: false },
    { pool: all, once: false },
  ]) {
    for (const target of input.priorities) {
      if (secondsOf(choices) >= enough) break
      if (choices.length >= policy.maxExercises) break
      // Lo que ya se ha estirado de paso deja sitio a otra zona.
      if (once && choices.some(({ tag }) => tag.targets.includes(target))) {
        continue
      }
      put(pick(pool, choices, 'stretch', [target], week))
    }
  }
  if (choices.filter(({ tag }) => tag.role === 'stretch').length < 2) return []
  if (input.canGrow) {
    fill(choices, enough, limit, 2, policy.maxHoldSeconds)
  }
  return choices.sort(inOrder).map(toItem)
}
