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
    estimatedMinutes: 26,
    equipment: ['band'],
    items: [
      { ref: 'lateral-band-walk', prescription: reps(3, 10, false, 30) },
      {
        ref: 'side-lying-hip-abduction',
        prescription: reps(3, 12, true, 30),
      },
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
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),

  definePlan({
    id: 'daily-essentials-15',
    name: {
      es: 'Esenciales diarios',
      ca: 'Essencials diaris',
      en: 'Daily essentials',
    },
    summary: {
      es: 'Agarre, respiración, cuello, frenado y pie en una sesión.',
      ca: 'Agarre, respiració, coll, frenada i peu en una sessió.',
      en: 'Grip, breathing, neck, braking and foot in one session.',
    },
    kind: 'focus',
    goal: 'general-mobility',
    level: 'beginner',
    regions: ['wrist-elbow', 'neck', 'ankle-foot', 'full-body'],
    timing: ['dedicated', 'morning'],
    estimatedMinutes: 15,
    equipment: ['band', 'dumbbell'],
    items: [
      { ref: 'finger-extension-band', prescription: reps(2, 12, true, 20) },
      { ref: 'farmer-carry', prescription: hold(3, 35, false, 45) },
      { ref: 'side-lying-breathing', prescription: breaths(1, 6) },
      {
        ref: 'lateral-shuffle-brake',
        prescription: reps(3, 5, false, 45),
      },
      { ref: 'levator-scapulae-stretch', prescription: hold(2, 30, true, 15) },
      { ref: 'heel-walk', prescription: reps(3, 20, false, 30) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),

  definePlan({
    id: 'wrist-grip-20',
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
    estimatedMinutes: 21,
    equipment: ['dumbbell'],
    items: [
      { ref: 'wrist-car', prescription: reps(2, 6, true, 15) },
      {
        ref: 'forearm-pronation-supination',
        prescription: reps(2, 8, true, 15),
      },
      { ref: 'eccentric-wrist-extension', prescription: reps(3, 10, true, 30) },
      { ref: 'grip-carry', prescription: hold(3, 25, true, 45) },
      { ref: 'wrist-flexor-stretch', prescription: hold(2, 30, true, 15) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),
]
