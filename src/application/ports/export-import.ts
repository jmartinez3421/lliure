import type { AssessmentResult } from '@/domain/assessment/types'
import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'
import type { ProgramEnrollment } from '@/domain/program/types'
import type {
  AppSettings,
  CustomRoutine,
  Favorite,
  Restriction,
  UserProfile,
  WeeklyPlan,
} from '@/domain/profile/types'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'

export const EXPORT_SCHEMA_VERSION = 2

export type ExportData = {
  sessions: SessionLog[]
  checkIns: DailyCheckIn[]
  assessments: AssessmentResult[]
  profiles: UserProfile[]
  weeklyPlans: WeeklyPlan[]
  customRoutines: CustomRoutine[]
  favorites: Favorite[]
  restrictions: Restriction[]
  settings: AppSettings[]
  breathingPresets: CustomBreathingPreset[]
  breathingSessions: BreathingSessionLog[]
  programEnrollments: ProgramEnrollment[]
}

export type ExportBundle = {
  app: 'lliure'
  schemaVersion: number
  contentVersion: string
  exportedAt: string
  data: ExportData
}

export type ImportOptions = {
  /** Antes de importar (operación destructiva), guardar una copia de seguridad. */
  createBackup?: boolean
}

export type ImportResult = {
  imported: number
  backup?: ExportBundle
}

export interface ExportImportService {
  exportBundle(): Promise<ExportBundle>
  backup(): Promise<ExportBundle>
  importBundle(
    bundle: ExportBundle,
    options?: ImportOptions,
  ): Promise<ImportResult>
}
