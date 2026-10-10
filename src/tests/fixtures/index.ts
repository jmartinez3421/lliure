/**
 * Fixtures anonimizados y deterministas para tests (Fase 0).
 *
 * No se importan desde código de producción. Cubren los escenarios del roadmap:
 * usuario nuevo, multideporte, poco tiempo, dolor, fatiga alta, restricción
 * regional, doble sesión, descanso e histórico largo.
 */
export { fixtureCatalog, fixtureExercises, fixtureRoutines } from './catalog'
export {
  doubleDayProfile,
  lowTimeProfile,
  makeProfile,
  multiSportProfile,
  newUserProfile,
  noEquipmentProfile,
  restDayProfile,
  sensitiveRegionsProfile,
} from './profiles'
export {
  domsCheckIn,
  highFatigueCheckIn,
  imminentActivityCheckIn,
  makeCheckIn,
  moderatePainCheckIn,
  neutralCheckIn,
  redFlagCheckIn,
  regionalReadinessCheckIn,
} from './checkins'
export { makeRestriction, restrictionFor } from './restrictions'
export {
  completedSession,
  longHistory,
  makeCompletedItem,
  makeSessionItem,
  makeSessionLog,
  partialSession,
} from './sessions'
