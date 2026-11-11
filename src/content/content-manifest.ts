import type { AssessmentProtocol } from '../domain/assessment/types'
import type { Exercise } from '../domain/exercise/types'
import type { TrainingProgram } from '../domain/program/types'
import type { RoutineTemplate } from '../domain/routine/types'
import { assessments } from './assessments/assessments'
import { exercises } from './exercises'
import { programs } from './programs/programs'
import { routines } from './routines/routines'
import { sources, type Source } from './sources/sources'

export type ContentManifest = {
  version: string
  updatedAt: string
  exercises: Exercise[]
  routines: RoutineTemplate[]
  assessments: AssessmentProtocol[]
  sources: Source[]
  programs: TrainingProgram[]
}

export const contentManifest: ContentManifest = {
  version: '1.4.0',
  updatedAt: '2026-11-11',
  exercises,
  routines,
  assessments,
  sources,
  programs,
}
