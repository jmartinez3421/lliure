import type { UserProfile } from '../profile/types'
import type { SessionLog } from '../session/types'
import type {
  ProgramBlock,
  ProgramEnrollment,
  ProgramNextStep,
  ProgramProgress,
  ProgramProgressionSuggestion,
  TrainingProgram,
} from './types'

/** ¿El programa encaja con el perfil (deporte, equipo, objetivos)? */
export function isProgramEligible(
  program: TrainingProgram,
  profile: UserProfile,
): boolean {
  const { sports, equipment, goals } = program.eligibility
  if (sports && sports.length > 0) {
    if (!sports.some((sport) => profile.sports.includes(sport))) return false
  }
  if (equipment && equipment.length > 0) {
    const available = new Set(profile.equipment)
    if (!equipment.every((item) => item === 'none' || available.has(item))) {
      return false
    }
  }
  if (goals && goals.length > 0) {
    if (!goals.some((goal) => profile.goals.includes(goal))) return false
  }
  return true
}

function programRoutineIds(program: TrainingProgram): Set<string> {
  return new Set([
    ...program.blocks.flatMap((block) => block.routineIds),
    ...(program.legacyRoutineIds ?? []),
  ])
}

/** Sesiones completadas atribuibles al programa desde la inscripción. */
export function programSessionsDone(
  enrollment: ProgramEnrollment,
  sessions: SessionLog[],
  program: TrainingProgram,
): number {
  const routineIds = programRoutineIds(program)
  const since = new Date(enrollment.startedAt).getTime()
  return sessions.filter((session) => {
    if (!session.completedAt) return false
    if (new Date(session.startedAt).getTime() < since) return false
    return (
      session.templateId !== undefined && routineIds.has(session.templateId)
    )
  }).length
}

export function programTotalSessions(program: TrainingProgram): number {
  return program.blocks.reduce(
    (total, block) => total + block.weeks * block.sessionsPerWeek,
    0,
  )
}

/**
 * Progreso recalculado desde las **sesiones realizadas** (no desde el
 * calendario): las semanas incompletas no penalizan.
 */
export function programProgress(
  program: TrainingProgram,
  sessionsDone: number,
): ProgramProgress {
  const total = programTotalSessions(program)
  const clamped = Math.max(0, Math.min(sessionsDone, total))
  const week = Math.min(
    program.durationWeeks,
    Math.floor(clamped / program.sessionsPerWeek) + 1,
  )

  let weekCursor = 0
  let blockIndex = 0
  let block: ProgramBlock | undefined
  for (let index = 0; index < program.blocks.length; index += 1) {
    const candidate = program.blocks[index]
    if (!candidate) continue
    if (week <= weekCursor + candidate.weeks) {
      blockIndex = index
      block = candidate
      break
    }
    weekCursor += candidate.weeks
  }

  const inDeload =
    program.deloadAfterWeeks !== undefined && week > program.deloadAfterWeeks
  const completed = total > 0 && sessionsDone >= total
  return {
    sessionsDone: clamped,
    week,
    totalWeeks: program.durationWeeks,
    blockIndex,
    block,
    inDeload,
    completed,
  }
}

/** Próximo paso: rutina del bloque actual, rotando según lo realizado. */
export function programNextStep(
  program: TrainingProgram,
  progress: ProgramProgress,
): ProgramNextStep {
  const block = progress.block
  if (!block || block.routineIds.length === 0) {
    return { kind: block?.kind ?? 'main', reasonKey: 'programs.step.done' }
  }
  const sessionsBeforeBlock = program.blocks
    .slice(0, progress.blockIndex)
    .reduce((total, item) => total + item.weeks * item.sessionsPerWeek, 0)
  const intoBlock = Math.max(0, progress.sessionsDone - sessionsBeforeBlock)
  const routineId = block.routineIds[intoBlock % block.routineIds.length]
  return {
    routineId,
    kind: progress.inDeload ? 'micro' : block.kind,
    reasonKey: progress.inDeload ? 'programs.step.deload' : block.focusKey,
  }
}

/** Progresión conservadora: mueve una sola variable según lo acumulado. */
export function suggestProgramProgression(
  program: TrainingProgram,
  sessionsDone: number,
): ProgramProgressionSuggestion | undefined {
  if (program.progressionRules.length === 0 || sessionsDone <= 0)
    return undefined
  const rule =
    program.progressionRules.find(
      (candidate) =>
        candidate.everySessions > 0 &&
        sessionsDone % candidate.everySessions === 0,
    ) ?? program.progressionRules[0]
  if (!rule) return undefined
  return { variable: rule.variable, reasonKey: rule.reasonKey }
}
