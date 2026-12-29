import { breaths, hold, reps } from '../exercises/defineExercise'
import { definePlan } from './definePlan'

const SAFE = {
  es: 'Tensión cómoda, nunca dolor. Si vas a hacer deporte, déjala para después.',
  ca: 'Tensió còmoda, mai dolor. Si has de fer esport, deixa-la per a després.',
  en: 'Comfortable tension, never pain. If you have sport, save it for after.',
}

/**
 * Elasticidad por zonas: dos series largas por postura, la dosis con la que se
 * gana rango si se repite varios días por semana (S2, S20).
 */
export const stretchPlans = [
  definePlan({
    id: 'hip-flexibility-12',
    name: {
      es: 'Elasticidad de cadera',
      ca: 'Elasticitat de maluc',
      en: 'Hip flexibility',
    },
    summary: {
      es: 'Flexor, glúteo y aductor con posturas largas.',
      ca: 'Flexor, gluti i adductor amb postures llargues.',
      en: 'Hip flexor, glute and adductor with long holds.',
    },
    kind: 'focus',
    goal: 'hip-rotation',
    level: 'intermediate',
    regions: ['hip-adductors'],
    timing: ['dedicated', 'evening'],
    estimatedMinutes: 12,
    items: [
      { ref: 'hip-90-90-switch', prescription: reps(1, 8, true, 5) },
      { ref: 'lizard-stretch', prescription: hold(2, 40, true, 5) },
      { ref: 'pigeon-stretch', prescription: hold(2, 40, true, 5) },
      { ref: 'frog-stretch', prescription: hold(2, 45, false, 5) },
      { ref: 'butterfly-stretch', prescription: hold(2, 45, false, 5) },
      { ref: 'breathing-360', prescription: breaths(1, 10) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'leg-flexibility-12',
    name: {
      es: 'Elasticidad de piernas',
      ca: 'Elasticitat de cames',
      en: 'Leg flexibility',
    },
    summary: {
      es: 'Cuádriceps, isquiotibiales y pies, de pie al suelo.',
      ca: 'Quàdriceps, isquiotibials i peus, de dret a terra.',
      en: 'Quads, hamstrings and feet, from standing to the floor.',
    },
    kind: 'focus',
    goal: 'general-mobility',
    level: 'intermediate',
    regions: ['knee', 'hip-adductors', 'ankle-foot'],
    timing: ['dedicated', 'evening'],
    estimatedMinutes: 12,
    equipment: ['wall'],
    items: [
      { ref: 'standing-quad-stretch', prescription: hold(2, 30, true, 5) },
      { ref: 'half-split-stretch', prescription: hold(2, 40, true, 5) },
      { ref: 'kneeling-toe-stretch', prescription: hold(2, 25, false, 5) },
      { ref: 'seated-straddle-stretch', prescription: hold(2, 45, false, 5) },
      { ref: 'supine-hamstring-stretch', prescription: hold(2, 40, true, 5) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'shoulder-flexibility-9',
    name: {
      es: 'Elasticidad de hombros y pecho',
      ca: 'Elasticitat d’espatlles i pit',
      en: 'Shoulder and chest flexibility',
    },
    summary: {
      es: 'Pectoral, dorsal y parte de atrás del hombro.',
      ca: 'Pectoral, dorsal i part de darrere de l’espatlla.',
      en: 'Chest, lats and the back of the shoulder.',
    },
    kind: 'focus',
    goal: 'shoulder-flexion',
    level: 'beginner',
    regions: ['shoulder-scapula', 'thoracic-spine'],
    timing: ['dedicated', 'evening'],
    estimatedMinutes: 9,
    equipment: ['wall'],
    items: [
      { ref: 'shoulder-car', prescription: reps(1, 3, true, 5) },
      { ref: 'wall-pec-stretch', prescription: hold(2, 30, true, 5) },
      { ref: 'wall-lat-stretch', prescription: hold(2, 30, false, 5) },
      { ref: 'puppy-stretch', prescription: hold(2, 40, false, 5) },
      { ref: 'sleeper-stretch', prescription: hold(2, 25, true, 5) },
      { ref: 'crocodile-breathing', prescription: breaths(1, 10) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'back-flexibility-9',
    name: {
      es: 'Espalda suelta',
      ca: 'Esquena relaxada',
      en: 'Loose back',
    },
    summary: {
      es: 'Costado, espalda baja y giro, sin prisa.',
      ca: 'Costat, esquena baixa i gir, sense pressa.',
      en: 'Side body, low back and twist, no rush.',
    },
    kind: 'focus',
    goal: 'thoracic-rotation',
    level: 'beginner',
    regions: ['thoracic-spine'],
    timing: ['dedicated', 'evening'],
    estimatedMinutes: 9,
    items: [
      { ref: 'cat-camel', prescription: reps(1, 8, false, 5) },
      {
        ref: 'standing-side-bend-stretch',
        prescription: hold(2, 25, true, 5),
      },
      { ref: 'side-childs-pose', prescription: hold(1, 30, true, 5) },
      { ref: 'sphinx-stretch', prescription: hold(2, 30, false, 5) },
      { ref: 'knees-to-chest-stretch', prescription: hold(2, 30, false, 5) },
      { ref: 'supine-twist-hold', prescription: hold(2, 30, true, 5) },
      { ref: 'side-lying-breathing', prescription: breaths(1, 12) },
    ],
    safetyNotes: SAFE,
  }),
]
