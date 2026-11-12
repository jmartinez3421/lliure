import type { AssessmentResult } from '@/domain/assessment/types'
import type { CustomExercise } from '@/domain/exercise/custom'
import type { Exercise } from '@/domain/exercise/types'
import type { ProgramEnrollment } from '@/domain/program/types'
import type {
  AppSettings,
  CustomRoutine,
  Favorite,
  Restriction,
  UserProfile,
  WeeklyPlan,
} from '@/domain/profile/types'
import type { RoutineTemplate } from '@/domain/routine/types'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'

export interface ExerciseRepository {
  list(): Promise<Exercise[]>
  getById(id: string): Promise<Exercise | undefined>
  listCustom(): Promise<CustomExercise[]>
  getCustomById(id: string): Promise<CustomExercise | undefined>
  saveCustom(exercise: CustomExercise): Promise<void>
  /** Borra el ejercicio y limpia rutinas propias y favoritos que lo usan. */
  deleteCustom(id: string): Promise<void>
  /** Borra todos los ejercicios propios con la misma limpieza en cascada. */
  clearCustom(): Promise<void>
}

export interface RoutineRepository {
  listTemplates(): Promise<RoutineTemplate[]>
  getTemplateById(id: string): Promise<RoutineTemplate | undefined>
  listCustom(): Promise<CustomRoutine[]>
  saveCustom(routine: CustomRoutine): Promise<void>
  deleteCustom(id: string): Promise<void>
}

export interface SessionRepository {
  save(log: SessionLog): Promise<void>
  getById(id: string): Promise<SessionLog | undefined>
  list(): Promise<SessionLog[]>
  remove(id: string): Promise<void>
  clear(): Promise<void>
}

export interface CheckInRepository {
  save(checkIn: DailyCheckIn): Promise<void>
  getById(id: string): Promise<DailyCheckIn | undefined>
  list(): Promise<DailyCheckIn[]>
  clear(): Promise<void>
}

export interface AssessmentRepository {
  save(result: AssessmentResult): Promise<void>
  list(): Promise<AssessmentResult[]>
  listByProtocol(protocolId: string): Promise<AssessmentResult[]>
  remove(id: string): Promise<void>
  clear(): Promise<void>
}

export interface ProfileRepository {
  get(): Promise<UserProfile | undefined>
  save(profile: UserProfile): Promise<void>
  getWeeklyPlan(id: string): Promise<WeeklyPlan | undefined>
  saveWeeklyPlan(plan: WeeklyPlan): Promise<void>
}

export interface SettingsRepository {
  get(): Promise<AppSettings | undefined>
  save(settings: AppSettings): Promise<void>
}

export interface FavoriteRepository {
  list(): Promise<Favorite[]>
  add(favorite: Favorite): Promise<void>
  remove(id: string): Promise<void>
  clear(): Promise<void>
}

export interface RestrictionRepository {
  list(): Promise<Restriction[]>
  save(restriction: Restriction): Promise<void>
  remove(id: string): Promise<void>
}

/** Inscripción activa en un programa (una sola). */
export interface ProgramRepository {
  get(): Promise<ProgramEnrollment | undefined>
  save(enrollment: ProgramEnrollment): Promise<void>
  clear(): Promise<void>
}
