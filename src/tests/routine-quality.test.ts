import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { validateContent } from '@/content/validation'
import { programSessionsDone } from '@/domain/program'
import type { RoutineTemplate } from '@/domain/routine/types'
import type { SessionLog } from '@/domain/session/types'

const routines = contentManifest.routines
const byId = new Map(contentManifest.exercises.map((item) => [item.id, item]))

function get(id: string): RoutineTemplate {
  const routine = routines.find((item) => item.id === id)
  if (!routine) throw new Error(`Falta la rutina ${id}`)
  return routine
}

/** Códigos del validador al cambiar una sola rutina. */
function codesWith(routine: RoutineTemplate): string[] {
  return validateContent({
    ...contentManifest,
    routines: routines.map((item) => (item.id === routine.id ? routine : item)),
  }).map((issue) => issue.code)
}

function exerciseIds(routine: RoutineTemplate): string[] {
  return routine.items.flatMap((item) =>
    item.kind === 'exercise' ? [item.exerciseId] : [],
  )
}

describe('routine quality rules', () => {
  it('rejects a routine that lasts much less than it promises', () => {
    const routine = get('morning-7')
    expect(codesWith({ ...routine, estimatedMinutes: 15 })).toContain(
      'routine-duration-mismatch',
    )
  })

  it('rejects a routine that hides the equipment it needs', () => {
    const routine = get('overhead-front-rack-12')
    expect(codesWith({ ...routine, equipment: ['none'] })).toContain(
      'routine-equipment-missing',
    )
  })

  it('rejects a routine that uses a documented duplicate', () => {
    const routine = get('pre-basketball')
    const items = routine.items.map((item) =>
      item.kind === 'exercise' && item.exerciseId === 'knee-to-wall'
        ? { ...item, exerciseId: 'ankle-knee-to-wall' }
        : item,
    )
    expect(codesWith({ ...routine, items })).toContain('routine-uses-duplicate')
  })

  it('rejects a routine that is almost a copy of another', () => {
    const copy = { ...get('post-run'), items: get('post-hiking').items }
    expect(codesWith(copy)).toContain('routine-overlap')
  })

  it('rejects a deload week the program never reaches', () => {
    const codes = validateContent({
      ...contentManifest,
      programs: contentManifest.programs.map((program) => ({
        ...program,
        deloadAfterWeeks: program.durationWeeks,
      })),
    }).map((issue) => issue.code)
    expect(codes).toContain('unreachable-deload')
  })
})

describe('curated routines', () => {
  it('gives almost every exercise a place in some routine', () => {
    const used = new Set(routines.flatMap(exerciseIds))
    const orphans = contentManifest.exercises
      .filter((exercise) => !exercise.duplicateOf && !used.has(exercise.id))
      .map((exercise) => exercise.id)
    expect(orphans.length, orphans.join(', ')).toBeLessThanOrEqual(3)
  })

  it('keeps beginner routines free of advanced technique', () => {
    for (const routine of routines.filter((r) => r.level === 'beginner')) {
      for (const id of exerciseIds(routine)) {
        expect(
          byId.get(id)?.complexity ?? 1,
          `${routine.id}: ${id}`,
        ).toBeLessThan(3)
      }
    }
  })

  it('ends programs of six weeks with a lighter week', () => {
    for (const program of contentManifest.programs) {
      if (program.deloadAfterWeeks === undefined) continue
      const last = program.blocks.at(-1)
      expect(last?.kind, program.id).toBe('micro')
      expect(program.deloadAfterWeeks).toBe(program.durationWeeks - 1)
      for (const id of last?.routineIds ?? []) {
        for (const exerciseId of exerciseIds(get(id))) {
          const exercise = byId.get(exerciseId)
          expect(exercise?.impact, `${id}: ${exerciseId}`).not.toBe('moderate')
          expect(exercise?.methods, `${id}: ${exerciseId}`).not.toContain(
            'eccentric',
          )
        }
      }
    }
  })

  it('still counts sessions of routines a program no longer proposes', () => {
    const program = contentManifest.programs.find(
      (item) => item.id === 'program-ankle-squat',
    )
    if (!program) throw new Error('Falta el programa')
    const session = (templateId: string): SessionLog => ({
      id: templateId,
      templateId,
      startedAt: '2026-12-02T09:00:00.000Z',
      completedAt: '2026-12-02T09:10:00.000Z',
      plannedItems: [],
      completedItems: [],
    })
    const done = programSessionsDone(
      {
        id: 'e1',
        programId: program.id,
        programVersion: 1,
        startedAt: '2026-12-01T00:00:00.000Z',
        days: [],
      },
      ['ankle-12', 'pre-running', 'ramp-universal', 'pre-golf'].map(session),
      program,
    )
    expect(done).toBe(3)
  })
})
