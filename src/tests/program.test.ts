import { describe, expect, it } from 'vitest'
import {
  isProgramEligible,
  programNextStep,
  programProgress,
  programSessionsDone,
  programTotalSessions,
  suggestProgramProgression,
} from '@/domain/program'
import type { ProgramEnrollment, TrainingProgram } from '@/domain/program/types'
import type { UserProfile } from '@/domain/profile/types'
import type { SessionLog } from '@/domain/session/types'

const program: TrainingProgram = {
  id: 'p1',
  version: 1,
  title: { es: 'P', ca: 'P', en: 'P' },
  summary: { es: 's', ca: 's', en: 's' },
  goal: 'general-mobility',
  durationWeeks: 4,
  sessionsPerWeek: 2,
  eligibility: { sports: ['crossfit'] },
  blocks: [
    {
      id: 'b1',
      focusKey: 'programs.focus.hipBase',
      weeks: 2,
      sessionsPerWeek: 2,
      kind: 'main',
      routineIds: ['r1', 'r2'],
    },
    {
      id: 'b2',
      focusKey: 'programs.focus.hipStrength',
      weeks: 2,
      sessionsPerWeek: 2,
      kind: 'main',
      routineIds: ['r3'],
    },
  ],
  progressionRules: [
    {
      variable: 'volume',
      reasonKey: 'programs.progression.volume',
      everySessions: 2,
    },
  ],
  deloadAfterWeeks: 3,
  outcomeMeasures: [],
}

function profile(over: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    sports: ['crossfit'],
    weeklySessions: { crossfit: 3 },
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: [],
    goals: ['general-mobility'],
    equipment: ['none'],
    sensitiveRegions: [],
    preferredSessionMinutes: 20,
    locale: 'es',
    ...over,
  }
}

const enrollment: ProgramEnrollment = {
  id: 'e1',
  programId: 'p1',
  programVersion: 1,
  startedAt: '2026-01-01T00:00:00.000Z',
  days: ['mon', 'wed'],
}

function session(
  id: string,
  templateId: string | undefined,
  startedAt: string,
): SessionLog {
  return {
    id,
    templateId,
    startedAt,
    completedAt: startedAt,
    plannedItems: [],
    completedItems: [],
  }
}

describe('program progress', () => {
  it('counts total sessions across blocks', () => {
    expect(programTotalSessions(program)).toBe(8)
  })

  it('recalculates the week from sessions performed', () => {
    expect(programProgress(program, 0).week).toBe(1)
    expect(programProgress(program, 2).week).toBe(2)
    expect(programProgress(program, 4).week).toBe(3)
    expect(programProgress(program, 6).week).toBe(4)
    expect(programProgress(program, 8).completed).toBe(true)
  })

  it('selects the block containing the week', () => {
    expect(programProgress(program, 0).blockIndex).toBe(0)
    expect(programProgress(program, 4).blockIndex).toBe(1)
  })

  it('flags the deload week', () => {
    expect(programProgress(program, 4).inDeload).toBe(false)
    expect(programProgress(program, 6).inDeload).toBe(true)
  })

  it('rotates the next routine within the block', () => {
    expect(
      programNextStep(program, programProgress(program, 0)).routineId,
    ).toBe('r1')
    expect(
      programNextStep(program, programProgress(program, 1)).routineId,
    ).toBe('r2')
    expect(
      programNextStep(program, programProgress(program, 4)).routineId,
    ).toBe('r3')
  })

  it('suggests a conservative progression by sessions', () => {
    expect(suggestProgramProgression(program, 0)).toBeUndefined()
    expect(suggestProgramProgression(program, 2)?.variable).toBe('volume')
  })
})

describe('program eligibility', () => {
  it('matches by sport', () => {
    expect(isProgramEligible(program, profile())).toBe(true)
    expect(isProgramEligible(program, profile({ sports: ['running'] }))).toBe(
      false,
    )
  })
})

describe('program sessions done', () => {
  it('counts only completed sessions with a program routine after enrollment', () => {
    const sessions: SessionLog[] = [
      session('s1', 'r1', '2026-01-02T09:00:00.000Z'),
      session('s2', 'r2', '2026-01-03T09:00:00.000Z'),
      session('s3', 'other', '2026-01-03T09:00:00.000Z'),
      session('s4', 'r1', '2025-12-31T09:00:00.000Z'),
    ]
    expect(programSessionsDone(enrollment, sessions, program)).toBe(2)
  })
})
