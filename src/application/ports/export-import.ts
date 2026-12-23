import type { AssessmentResult } from '@/domain/assessment/types'
import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'
import type { CustomExercise } from '@/domain/exercise/custom'
import type { ProgramEnrollment } from '@/domain/program/types'
import type {
  AppSettings,
  CustomRoutine,
  Favorite,
  Reminder,
  Restriction,
  UserProfile,
  WeeklyPlan,
} from '@/domain/profile/types'
import type { GamificationEvent } from '@/domain/gamification'
import type { WellnessSessionLog } from '@/domain/wellness/types'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'

export const EXPORT_SCHEMA_VERSION = 4

export type ExportData = {
  sessions: SessionLog[]
  checkIns: DailyCheckIn[]
  assessments: AssessmentResult[]
  profiles: UserProfile[]
  weeklyPlans: WeeklyPlan[]
  customRoutines: CustomRoutine[]
  customExercises: CustomExercise[]
  favorites: Favorite[]
  restrictions: Restriction[]
  settings: AppSettings[]
  breathingPresets: CustomBreathingPreset[]
  breathingSessions: BreathingSessionLog[]
  programEnrollments: ProgramEnrollment[]
  reminders: Reminder[]
  /** Recogidas, compras y accesorios; el resto del juego se deriva. */
  gamification: GamificationEvent[]
  wellnessLogs: WellnessSessionLog[]
}

/**
 * `replace` sustituye todo (destructivo); `merge` añade sin borrar (idempotente
 * por id, de modo que importar dos veces no duplica entidades).
 */
export type ImportMode = 'replace' | 'merge'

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
  /** `replace` (por defecto) o `merge`. */
  mode?: ImportMode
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
  /** Borra todos los datos de usuario (no `meta`). */
  clearAll(): Promise<void>
}
