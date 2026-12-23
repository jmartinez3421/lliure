import type {
  AssessmentRepository,
  CheckInRepository,
  ExerciseRepository,
  FavoriteRepository,
  ProfileRepository,
  ProgramRepository,
  RestrictionRepository,
  RoutineRepository,
  SessionRepository,
  SettingsRepository,
} from '@/application/ports/repositories'
import type { AnalyticsRepository } from '@/application/ports/analytics'
import type { ActiveSessionStore } from '@/application/ports/active-session'
import type {
  ActiveBreathingStore,
  BreathingRepository,
} from '@/application/ports/breathing'
import type { GamificationRepository } from '@/application/ports/gamification'
import type {
  ActiveWellnessStore,
  WellnessRepository,
} from '@/application/ports/wellness'
import type { ReminderRepository } from '@/application/ports/reminders'
import type { PersistedPlayer } from '@/domain/session/player'
import type { CustomExercise } from '@/domain/exercise/custom'
import { exercises, exercisesById, routines } from '@/content'
import type { CustomRoutine } from '@/domain/profile/types'
import { nowIso } from '@/lib/time'
import { type LliureDatabase } from './db'
import { toAppSettings } from './settings-mapper'

const SETTINGS_ID = 'app'

/** Quita los ids indicados de rutinas propias y favoritos de ejercicio. */
async function removeCustomExerciseReferences(
  db: LliureDatabase,
  ids: ReadonlySet<string>,
): Promise<void> {
  if (ids.size === 0) return

  await db.customRoutines.toCollection().modify((routine: CustomRoutine) => {
    const items = routine.items.filter(
      (item) => item.kind !== 'exercise' || !ids.has(item.exerciseId),
    )
    if (items.length !== routine.items.length) {
      routine.items = items
      routine.updatedAt = nowIso()
    }
  })

  const favorites = await db.favorites.toArray()
  const stale = favorites
    .filter(
      (favorite) => favorite.refType === 'exercise' && ids.has(favorite.refId),
    )
    .map((favorite) => favorite.id)
  if (stale.length > 0) {
    await db.favorites.bulkDelete(stale)
  }
}

/** Catálogo de fábrica estático + ejercicios propios en IndexedDB. */
export function createExerciseRepository(
  db: LliureDatabase,
): ExerciseRepository {
  return {
    list: async () => exercises,
    getById: async (id) => exercisesById.get(id),
    listCustom: () =>
      db.customExercises.orderBy('updatedAt').reverse().toArray(),
    getCustomById: (id) => db.customExercises.get(id),
    saveCustom: async (exercise: CustomExercise) => {
      await db.customExercises.put(exercise)
    },
    deleteCustom: (id) =>
      db.transaction(
        'rw',
        [db.customExercises, db.customRoutines, db.favorites],
        async () => {
          await db.customExercises.delete(id)
          await removeCustomExerciseReferences(db, new Set([id]))
        },
      ),
    clearCustom: () =>
      db.transaction(
        'rw',
        [db.customExercises, db.customRoutines, db.favorites],
        async () => {
          const ids = new Set(
            (await db.customExercises.toArray()).map((exercise) => exercise.id),
          )
          await db.customExercises.clear()
          await removeCustomExerciseReferences(db, ids)
        },
      ),
  }
}

export function createRoutineRepository(db: LliureDatabase): RoutineRepository {
  return {
    listTemplates: async () => routines,
    getTemplateById: async (id) =>
      routines.find((routine) => routine.id === id),
    listCustom: () => db.customRoutines.toArray(),
    saveCustom: async (routine) => {
      await db.customRoutines.put(routine)
    },
    deleteCustom: async (id) => {
      await db.customRoutines.delete(id)
    },
  }
}

export function createSessionRepository(db: LliureDatabase): SessionRepository {
  return {
    save: async (log) => {
      await db.sessions.put(log)
    },
    getById: (id) => db.sessions.get(id),
    list: () => db.sessions.orderBy('startedAt').reverse().toArray(),
    remove: async (id) => {
      await db.sessions.delete(id)
    },
    clear: async () => {
      await db.sessions.clear()
    },
  }
}

export function createCheckInRepository(db: LliureDatabase): CheckInRepository {
  return {
    save: async (checkIn) => {
      await db.checkIns.put(checkIn)
    },
    getById: (id) => db.checkIns.get(id),
    list: () => db.checkIns.orderBy('createdAt').reverse().toArray(),
    clear: async () => {
      await db.checkIns.clear()
    },
  }
}

export function createAssessmentRepository(
  db: LliureDatabase,
): AssessmentRepository {
  return {
    save: async (result) => {
      await db.assessments.put(result)
    },
    list: () => db.assessments.orderBy('performedAt').reverse().toArray(),
    listByProtocol: (protocolId) =>
      db.assessments.where('protocolId').equals(protocolId).toArray(),
    remove: async (id) => {
      await db.assessments.delete(id)
    },
    clear: async () => {
      await db.assessments.clear()
    },
  }
}

export function createProfileRepository(db: LliureDatabase): ProfileRepository {
  return {
    get: () => db.profiles.toCollection().first(),
    save: async (profile) => {
      await db.profiles.put(profile)
    },
    getWeeklyPlan: (id) => db.weeklyPlans.get(id),
    saveWeeklyPlan: async (plan) => {
      await db.weeklyPlans.put(plan)
    },
  }
}

export function createSettingsRepository(
  db: LliureDatabase,
): SettingsRepository {
  return {
    get: async () => {
      const stored = await db.settings.get(SETTINGS_ID)
      return stored ? toAppSettings(stored) : undefined
    },
    save: async (settings) => {
      await db.settings.put({ id: SETTINGS_ID, ...settings })
    },
  }
}

export function createFavoriteRepository(
  db: LliureDatabase,
): FavoriteRepository {
  return {
    list: () => db.favorites.toArray(),
    add: async (favorite) => {
      await db.favorites.put(favorite)
    },
    remove: async (id) => {
      await db.favorites.delete(id)
    },
    clear: async () => {
      await db.favorites.clear()
    },
  }
}

export function createRestrictionRepository(
  db: LliureDatabase,
): RestrictionRepository {
  return {
    list: () => db.restrictions.toArray(),
    save: async (restriction) => {
      await db.restrictions.put(restriction)
    },
    remove: async (id) => {
      await db.restrictions.delete(id)
    },
  }
}

export function createActiveSessionStore(
  db: LliureDatabase,
): ActiveSessionStore {
  return {
    load: async (): Promise<PersistedPlayer | undefined> => {
      const record = await db.activeSessions.get('active')
      if (!record) return undefined
      const { id: _id, ...snapshot } = record
      return snapshot
    },
    save: async (snapshot) => {
      await db.activeSessions.put({ id: 'active', ...snapshot })
    },
    clear: async () => {
      await db.activeSessions.delete('active')
    },
  }
}

export function createReminderRepository(
  db: LliureDatabase,
): ReminderRepository {
  return {
    list: () => db.reminders.toArray(),
    save: async (reminder) => {
      await db.reminders.put(reminder)
    },
    remove: async (id) => {
      await db.reminders.delete(id)
    },
  }
}

export function createAnalyticsRepository(
  db: LliureDatabase,
): AnalyticsRepository {
  return {
    list: () => db.analyticsEvents.orderBy('at').toArray(),
    add: async (record) => {
      await db.analyticsEvents.put(record)
    },
    clear: async () => {
      await db.analyticsEvents.clear()
    },
  }
}

export function createActiveBreathingStore(
  db: LliureDatabase,
): ActiveBreathingStore {
  return {
    load: async () => {
      const record = await db.activeBreathing.get('active-breathing')
      if (!record) return undefined
      return {
        plan: record.plan,
        status: record.status,
        stepIndex: record.stepIndex,
        remainingMs: record.remainingMs,
        savedAtMs: record.savedAtMs,
      }
    },
    save: async (snapshot) => {
      await db.activeBreathing.put({ id: 'active-breathing', ...snapshot })
    },
    clear: async () => {
      await db.activeBreathing.delete('active-breathing')
    },
  }
}

export function createProgramRepository(db: LliureDatabase): ProgramRepository {
  return {
    get: () => db.programs.toCollection().first(),
    save: async (enrollment) => {
      await db.programs.put(enrollment)
    },
    clear: async () => {
      await db.programs.clear()
    },
  }
}

export function createBreathingRepository(
  db: LliureDatabase,
): BreathingRepository {
  return {
    listPresets: () =>
      db.breathingPresets.orderBy('updatedAt').reverse().toArray(),
    savePreset: async (preset) => {
      await db.breathingPresets.put(preset)
    },
    deletePreset: async (id) => {
      await db.breathingPresets.delete(id)
    },
    listSessions: () =>
      db.breathingSessions.orderBy('startedAt').reverse().toArray(),
    saveSession: async (session) => {
      await db.breathingSessions.put(session)
    },
    removeSession: async (id) => {
      await db.breathingSessions.delete(id)
    },
    clearSessions: async () => {
      await db.breathingSessions.clear()
    },
  }
}

export function createGamificationRepository(
  db: LliureDatabase,
): GamificationRepository {
  return {
    list: () => db.gamificationState.toArray(),
    save: async (event) => {
      await db.gamificationState.put(event)
    },
    clear: async () => {
      await db.gamificationState.clear()
    },
  }
}

export function createWellnessRepository(
  db: LliureDatabase,
): WellnessRepository {
  return {
    listSessions: () =>
      db.wellnessLogs.orderBy('startedAt').reverse().toArray(),
    saveSession: async (session) => {
      await db.wellnessLogs.put(session)
    },
    clearSessions: async () => {
      await db.wellnessLogs.clear()
    },
  }
}

export function createActiveWellnessStore(
  db: LliureDatabase,
): ActiveWellnessStore {
  return {
    load: async () => {
      const record = await db.activeWellness.get('active-wellness')
      if (!record) return undefined
      const { id: _id, ...snapshot } = record
      return snapshot
    },
    save: async (snapshot) => {
      await db.activeWellness.put({ id: 'active-wellness', ...snapshot })
    },
    clear: async () => {
      await db.activeWellness.delete('active-wellness')
    },
  }
}
