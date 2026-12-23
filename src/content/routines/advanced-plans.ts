import { breaths, hold, reps } from '../exercises/defineExercise'
import { definePlan } from './definePlan'

const SAFE = {
  es: 'Detente si notas dolor agudo o creciente.',
  ca: 'Atura’t si notes dolor agut o creixent.',
  en: 'Stop if you feel sharp or worsening pain.',
}

/** Rutinas P1 que dan uso a los ejercicios de cadera/rodilla y muñeca. */
export const advancedPlans = [
  definePlan({
    id: 'hip-knee-control-25',
    version: 2,
    name: {
      es: 'Cadera y rodilla con control',
      ca: 'Maluc i genoll amb control',
      en: 'Hip and knee control',
    },
    summary: {
      es: 'Glúteo medio, aductores y cuádriceps con control unilateral.',
      ca: 'Gluti mitjà, adductors i quàdriceps amb control unilateral.',
      en: 'Glute med, adductors and quadriceps with single-leg control.',
    },
    kind: 'focus',
    goal: 'knee-control',
    level: 'intermediate',
    regions: ['hip-adductors', 'knee'],
    timing: ['pre-workout', 'dedicated'],
    estimatedMinutes: 25,
    equipment: ['wall', 'band'],
    items: [
      { ref: 'hip-cars', prescription: reps(1, 5, true, 5), phase: 'mobilise' },
      { ref: 'lateral-band-walk', prescription: reps(3, 10, false, 30) },
      { ref: 'side-lying-hip-abduction', prescription: reps(3, 12, true, 30) },
      {
        ref: 'adductor-squeeze-isometric',
        prescription: hold(3, 25, false, 30),
      },
      {
        ref: 'single-leg-hamstring-bridge',
        prescription: reps(3, 6, true, 30),
      },
      { ref: 'spanish-squat-isometric', prescription: hold(3, 35, false, 45) },
      { ref: 'split-squat-isometric', prescription: hold(3, 20, true, 30) },
      { ref: 'piriformis-stretch', prescription: hold(1, 40, true, 0) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),

  definePlan({
    id: 'daily-essentials-15',
    version: 2,
    name: {
      es: 'Esenciales diarios',
      ca: 'Essencials diaris',
      en: 'Daily essentials',
    },
    summary: {
      es: 'Cadera, agarre, cuello, equilibrio y pie en una sesión.',
      ca: 'Maluc, agarre, coll, equilibri i peu en una sessió.',
      en: 'Hips, grip, neck, balance and feet in one session.',
    },
    kind: 'focus',
    goal: 'general-mobility',
    level: 'beginner',
    regions: ['wrist-elbow', 'neck', 'ankle-foot', 'full-body'],
    timing: ['dedicated', 'morning'],
    estimatedMinutes: 14,
    equipment: ['dumbbell', 'band'],
    items: [
      { ref: 'cat-camel', prescription: reps(1, 10, false, 5) },
      { ref: 'hip-90-90-switch', prescription: reps(1, 10, false, 5) },
      { ref: 'chin-tuck', prescription: breaths(2, 5, 5) },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 5, true, 5) },
      { ref: 'heel-walk', prescription: reps(2, 20, false, 15) },
      { ref: 'farmer-carry', prescription: hold(3, 35, false, 30) },
      { ref: 'finger-extension-band', prescription: reps(2, 12, true, 10) },
      { ref: 'levator-scapulae-stretch', prescription: hold(1, 30, true, 5) },
      { ref: 'side-lying-breathing', prescription: breaths(1, 12) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),

  definePlan({
    id: 'wrist-grip-20',
    version: 2,
    name: {
      es: 'Muñeca y agarre',
      ca: 'Canell i agarre',
      en: 'Wrist and grip',
    },
    summary: {
      es: 'Antebrazo, muñeca y agarre para escalada, raqueta y combate.',
      ca: 'Avantbraç, canell i agarre per escalada, raqueta i combat.',
      en: 'Forearm, wrist and grip for climbing, racket and combat.',
    },
    kind: 'focus',
    goal: 'wrist-extension',
    level: 'beginner',
    regions: ['wrist-elbow'],
    timing: ['dedicated', 'pre-workout'],
    estimatedMinutes: 20,
    equipment: ['dumbbell', 'band'],
    items: [
      {
        ref: 'forearm-pronation-supination',
        prescription: reps(2, 8, true, 10),
      },
      { ref: 'wrist-flexion-rock', prescription: reps(1, 10, false, 5) },
      { ref: 'wrist-extension-rock', prescription: reps(1, 10, false, 5) },
      { ref: 'eccentric-wrist-extension', prescription: reps(3, 10, true, 30) },
      { ref: 'grip-carry', prescription: hold(3, 25, true, 45) },
      { ref: 'finger-extension-band', prescription: reps(2, 12, true, 15) },
      { ref: 'wrist-flexor-stretch', prescription: hold(2, 30, true, 10) },
      { ref: 'wrist-extensor-stretch', prescription: hold(2, 30, true, 10) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),
]
