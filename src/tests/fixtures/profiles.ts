import {
  DEFAULT_SET_REST_SECONDS,
  type UserProfile,
} from '@/domain/profile/types'
import type { UserSportProfile } from '@/domain/sports'

/**
 * Factorías de perfil deterministas y anonimizadas. Todas las fechas son fijas
 * para que los tests sean reproducibles; no se usa `Date.now()` ni aleatoriedad.
 */

const BASE_PROFILE: UserProfile = {
  id: 'fx-profile',
  sports: ['general'],
  weeklySessions: { general: 3 },
  trainingDays: ['mon', 'wed', 'fri'],
  doubleDays: [],
  goals: ['general-mobility'],
  equipment: ['none'],
  sensitiveRegions: [],
  preferredSessionMinutes: 15,
  setRestSeconds: DEFAULT_SET_REST_SECONDS,
  locale: 'es',
  onboardingCompletedAt: '2026-01-01T08:00:00.000Z',
}

export function makeProfile(over: Partial<UserProfile> = {}): UserProfile {
  return { ...BASE_PROFILE, ...over }
}

/** Usuario recién dado de alta: un deporte general y preferencias por defecto. */
export function newUserProfile(): UserProfile {
  return makeProfile({ id: 'fx-new-user' })
}

function multiSportProfiles(): UserSportProfile[] {
  return [
    {
      sportId: 'kickboxing',
      priority: 'primary',
      level: 'intermediate',
      weeklyFrequency: 3,
      sessionMinutes: 15,
      days: ['mon', 'wed', 'fri'],
      sessionTypes: ['combat', 'power'],
    },
    {
      sportId: 'running',
      priority: 'secondary',
      level: 'beginner',
      weeklyFrequency: 2,
      sessionMinutes: 10,
      days: ['tue', 'sat'],
      sessionTypes: ['endurance'],
    },
  ]
}

/** Practica dos deportes (combate + resistencia). */
export function multiSportProfile(): UserProfile {
  return makeProfile({
    id: 'fx-multisport',
    sports: ['kickboxing', 'running'],
    weeklySessions: { kickboxing: 3, running: 2 },
    sportProfiles: multiSportProfiles(),
    trainingDays: ['mon', 'tue', 'wed', 'fri', 'sat'],
    goals: ['adductor-length', 'general-mobility'],
    weeklySchedule: {
      mon: ['kickboxing'],
      tue: ['running'],
      wed: ['kickboxing'],
      thu: [],
      fri: ['kickboxing'],
      sat: ['running'],
      sun: [],
    },
  })
}

/** Poco tiempo disponible: sesiones muy cortas. */
export function lowTimeProfile(): UserProfile {
  return makeProfile({
    id: 'fx-low-time',
    preferredSessionMinutes: 6,
    trainingDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
  })
}

/** Día de descanso (sin actividad programada). */
export function restDayProfile(): UserProfile {
  return makeProfile({
    id: 'fx-rest-day',
    trainingDays: [],
    doubleDays: [],
    weeklySchedule: {
      mon: [],
      tue: [],
      wed: [],
      thu: [],
      fri: [],
      sat: [],
      sun: [],
    },
  })
}

/** Día doble (dos actividades el mismo día). */
export function doubleDayProfile(): UserProfile {
  return makeProfile({
    id: 'fx-double-day',
    sports: ['crossfit', 'running'],
    weeklySessions: { crossfit: 3, running: 3 },
    trainingDays: ['mon', 'wed', 'fri'],
    doubleDays: ['wed'],
    weeklySchedule: {
      mon: ['crossfit'],
      tue: [],
      wed: ['crossfit', 'running'],
      thu: [],
      fri: ['crossfit'],
      sat: [],
      sun: [],
    },
  })
}

/** Perfil con equipo limitado (solo sin material). */
export function noEquipmentProfile(): UserProfile {
  return makeProfile({ id: 'fx-no-equipment', equipment: ['none'] })
}

/** Perfil con zonas sensibles declaradas. */
export function sensitiveRegionsProfile(): UserProfile {
  return makeProfile({
    id: 'fx-sensitive',
    sensitiveRegions: ['shoulder-scapula', 'neck'],
  })
}
