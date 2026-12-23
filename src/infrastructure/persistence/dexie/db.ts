import Dexie, { type Table } from 'dexie'
import type { AssessmentResult } from '@/domain/assessment/types'
import type { CustomExercise } from '@/domain/exercise/custom'
import type {
  AppSettings,
  CustomRoutine,
  Favorite,
  Reminder,
  Restriction,
  UserProfile,
  WeeklyPlan,
} from '@/domain/profile/types'
import type { StoredAnalyticsEvent } from '@/domain/analytics/events'
import type { ProgramEnrollment } from '@/domain/program/types'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import type { PersistedPlayer } from '@/domain/session/player'
import type {
  BreathingSessionLog,
  CustomBreathingPreset,
} from '@/domain/breathing/types'
import type { GamificationEvent } from '@/domain/gamification'
import type {
  PersistedWellness,
  WellnessSessionLog,
} from '@/domain/wellness/types'
import { migrateProfileToMultisport } from '@/domain/sports'

export const SCHEMA_VERSION = 15
export const SCHEMA_VERSION_KEY = 'schemaVersion'
export const APPLIED_MIGRATIONS_KEY = 'appliedMigrations'
export const CONTENT_VERSION_KEY = 'contentVersion'

/** Registro de migraciones aplicadas (forward-only). */
export const MIGRATIONS = [
  '001_initial',
  '002_active_session',
  '003_reminders',
  '004_multisport_profile',
  '005_breathing',
  '006_session_integrity',
  '007_restriction_strategy',
  '008_program_enrollment',
  '009_weekly_goal',
  '010_active_breathing',
  '011_analytics',
  '012_reduced_motion',
  '013_custom_exercises',
  '014_gamification_and_wellness',
  '015_unified_wellness',
] as const

export type SyncMeta = {
  key: string
  value: string
}

export type StoredSettings = AppSettings & { id: string }

export type ActiveSessionRecord = PersistedPlayer & { id: string }

export type ActiveWellnessRecord = PersistedWellness & { id: string }

export class LliureDatabase extends Dexie {
  sessions!: Table<SessionLog, string>
  checkIns!: Table<DailyCheckIn, string>
  assessments!: Table<AssessmentResult, string>
  profiles!: Table<UserProfile, string>
  weeklyPlans!: Table<WeeklyPlan, string>
  customRoutines!: Table<CustomRoutine, string>
  customExercises!: Table<CustomExercise, string>
  favorites!: Table<Favorite, string>
  restrictions!: Table<Restriction, string>
  settings!: Table<StoredSettings, string>
  activeSessions!: Table<ActiveSessionRecord, string>
  reminders!: Table<Reminder, string>
  breathingPresets!: Table<CustomBreathingPreset, string>
  breathingSessions!: Table<BreathingSessionLog, string>
  programs!: Table<ProgramEnrollment, string>
  analyticsEvents!: Table<StoredAnalyticsEvent, string>
  gamificationState!: Table<GamificationEvent, string>
  wellnessLogs!: Table<WellnessSessionLog, string>
  activeWellness!: Table<ActiveWellnessRecord, string>
  meta!: Table<SyncMeta, string>

  constructor(name = 'lliure') {
    super(name)

    // 001_initial: esquema base.
    this.version(1).stores({
      sessions: 'id, startedAt, templateId',
      checkIns: 'id, createdAt',
      assessments: 'id, protocolId, performedAt',
      profiles: 'id',
      weeklyPlans: 'id, weekStart',
      customRoutines: 'id, updatedAt',
      favorites: 'id, refType, refId',
      restrictions: 'id, region',
      settings: 'id',
      meta: 'key',
    })

    // 002_active_session: sesión activa restaurable.
    this.version(2).stores({
      activeSessions: 'id',
    })

    // 003_reminders: recordatorios locales.
    this.version(3).stores({
      reminders: 'id',
    })

    // 004_multisport_profile: mapea el perfil V1 al modelo multideporte.
    // Idempotente: si ya hay `sportProfiles`, la migración no hace nada.
    this.version(4)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('profiles')
          .toCollection()
          .modify((profile: UserProfile) => {
            Object.assign(profile, migrateProfileToMultisport(profile))
          }),
      )

    // 005_breathing: respiración guiada (presets propios y registro de sesiones).
    this.version(5).stores({
      breathingPresets: 'id, updatedAt',
      breathingSessions: 'id, startedAt, mode',
    })

    // 006_session_integrity: marca los logs anteriores como `legacy-assumed`
    // (asumían ejecución completa). No reescribe datos: solo añade fidelidad.
    this.version(6)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('sessions')
          .toCollection()
          .modify((session: SessionLog) => {
            if (!session.completionConfidence) {
              session.completionConfidence = 'legacy-assumed'
            }
          }),
      )

    // 007_restriction_strategy: rellena la estrategia por defecto (`avoid`) en
    // las restricciones existentes. Idempotente.
    this.version(7)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('restrictions')
          .toCollection()
          .modify((restriction: Restriction) => {
            if (!restriction.strategy) restriction.strategy = 'avoid'
          }),
      )

    // 008_program_enrollment: inscripción activa en un programa de semanas.
    this.version(8).stores({
      programs: 'id',
    })

    // 009_weekly_goal: objetivo semanal por defecto si faltaba. Idempotente.
    this.version(9)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('settings')
          .toCollection()
          .modify((settings: StoredSettings) => {
            if (!settings.weeklyGoal) {
              settings.weeklyGoal = { kind: 'sessions', target: 3 }
            }
          }),
      )

    // 010_active_breathing: respiración activa restaurable.
    this.version(10).stores({
      activeBreathing: 'id',
    })

    // 011_analytics: eventos locales mínimos (solo con consentimiento).
    this.version(11).stores({
      analyticsEvents: 'id, name, at',
    })

    // 012_reduced_motion: preferencia de movimiento reducido. Idempotente.
    this.version(12)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('settings')
          .toCollection()
          .modify((settings: StoredSettings) => {
            if (settings.reducedMotion === undefined) {
              settings.reducedMotion = false
            }
          }),
      )

    // 013_custom_exercises: ejercicios creados por el usuario.
    this.version(13).stores({
      customExercises: 'id, updatedAt',
    })

    // 014_gamification_and_wellness: decisiones del juego (recogidas, compras,
    // accesorios) y prácticas de Calma. Una fila por evento, con id estable.
    this.version(14).stores({
      gamificationState: 'id',
      wellnessLogs: 'id, startedAt',
      activeWellness: 'id',
    })

    // 015_unified_wellness: `activeWellness` sustituye a la respiración activa,
    // que solo guardaba una práctica a medias. El historial no se toca.
    this.version(15).stores({
      activeBreathing: null,
    })
  }
}
