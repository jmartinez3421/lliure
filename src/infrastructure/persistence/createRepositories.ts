import type {
  ActiveBreathingStore,
  ActiveSessionStore,
  ActiveWellnessStore,
  AnalyticsRepository,
  AssessmentRepository,
  BreathingRepository,
  CheckInRepository,
  ExerciseRepository,
  ExportImportService,
  FavoriteRepository,
  GamificationRepository,
  ProfileRepository,
  ProgramRepository,
  ReminderRepository,
  RestrictionRepository,
  RoutineRepository,
  SessionRepository,
  SettingsRepository,
  WellnessRepository,
} from '@/application/ports'
import { LliureDatabase } from './dexie/db'
import { createExportImportService } from './dexie/export-import'
import {
  createActiveBreathingStore,
  createActiveSessionStore,
  createActiveWellnessStore,
  createAnalyticsRepository,
  createAssessmentRepository,
  createBreathingRepository,
  createCheckInRepository,
  createExerciseRepository,
  createFavoriteRepository,
  createGamificationRepository,
  createProfileRepository,
  createProgramRepository,
  createReminderRepository,
  createRestrictionRepository,
  createRoutineRepository,
  createSessionRepository,
  createSettingsRepository,
  createWellnessRepository,
} from './dexie/repositories'

export type Repositories = {
  exercises: ExerciseRepository
  routines: RoutineRepository
  sessions: SessionRepository
  checkIns: CheckInRepository
  assessments: AssessmentRepository
  profile: ProfileRepository
  settings: SettingsRepository
  favorites: FavoriteRepository
  restrictions: RestrictionRepository
  activeSession: ActiveSessionStore
  reminders: ReminderRepository
  breathing: BreathingRepository
  activeBreathing: ActiveBreathingStore
  program: ProgramRepository
  analytics: AnalyticsRepository
  gamification: GamificationRepository
  wellness: WellnessRepository
  activeWellness: ActiveWellnessStore
  exportImport: ExportImportService
}

/**
 * Crea los repositorios sobre Dexie. Dexie funciona tanto en web como dentro del
 * WebView de Capacitor; un adaptador nativo (p. ej. SQLite) puede sustituirse
 * detrás de los mismos puertos.
 */
export function createRepositories(
  db: LliureDatabase = new LliureDatabase(),
): Repositories {
  return {
    exercises: createExerciseRepository(db),
    routines: createRoutineRepository(db),
    sessions: createSessionRepository(db),
    checkIns: createCheckInRepository(db),
    assessments: createAssessmentRepository(db),
    profile: createProfileRepository(db),
    settings: createSettingsRepository(db),
    favorites: createFavoriteRepository(db),
    restrictions: createRestrictionRepository(db),
    activeSession: createActiveSessionStore(db),
    reminders: createReminderRepository(db),
    breathing: createBreathingRepository(db),
    activeBreathing: createActiveBreathingStore(db),
    program: createProgramRepository(db),
    analytics: createAnalyticsRepository(db),
    gamification: createGamificationRepository(db),
    wellness: createWellnessRepository(db),
    activeWellness: createActiveWellnessStore(db),
    exportImport: createExportImportService(db),
  }
}
