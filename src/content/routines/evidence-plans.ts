import { breaths, hold, reps } from '../exercises/defineExercise'
import { definePlan } from './definePlan'

const SAFE = {
  es: 'Detente si notas dolor agudo o creciente.',
  ca: 'Atura’t si notes dolor agut o creixent.',
  en: 'Stop if you feel sharp or worsening pain.',
}

/**
 * Rutinas que dan uso directo a los ejercicios de la Iteración 2. Evitan
 * crear ejercicios huérfanos y mantienen la lógica de fases.
 */
export const evidencePlans = [
  definePlan({
    id: 'posterior-chain-resilience-20',
    version: 2,
    name: {
      es: 'Cadena posterior resiliente',
      ca: 'Cadena posterior resilient',
      en: 'Resilient posterior chain',
    },
    summary: {
      es: 'Isquios, aductores y tobillo con control excéntrico y equilibrio.',
      ca: 'Isquios, adductors i turmell amb control excèntric i equilibri.',
      en: 'Hamstrings, adductors and ankle with eccentric control and balance.',
    },
    kind: 'focus',
    goal: 'knee-control',
    level: 'intermediate',
    regions: ['knee', 'hip-adductors', 'ankle-foot'],
    timing: ['pre-workout', 'dedicated'],
    estimatedMinutes: 18,
    equipment: ['band', 'bench'],
    items: [
      { ref: 'dynamic-hamstring-sweep', prescription: reps(1, 10, true, 5) },
      { ref: 'ankle-eversion-isometric', prescription: hold(3, 25, true, 20) },
      { ref: 'single-leg-balance-y-reach', prescription: reps(2, 5, true, 30) },
      {
        ref: 'nordic-hamstring-curl-assisted',
        prescription: reps(3, 5, false, 60),
      },
      {
        ref: 'copenhagen-adduction-long-lever',
        prescription: hold(2, 18, true, 40),
      },
      { ref: 'single-leg-rdl-reach', prescription: reps(3, 8, true, 30) },
      { ref: 'hamstring-hinge-stretch', prescription: hold(1, 40, true, 0) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'moderate',
  }),

  definePlan({
    id: 'overhead-neck-reset-10',
    version: 2,
    name: {
      es: 'Hombro overhead y cuello',
      ca: 'Espatlla overhead i coll',
      en: 'Overhead shoulder and neck',
    },
    summary: {
      es: 'Escápula, manguito y cuello para trabajo por encima de la cabeza.',
      ca: 'Escàpula, manegot i coll per a treball per sobre del cap.',
      en: 'Scapula, cuff and neck for overhead work.',
    },
    kind: 'focus',
    goal: 'shoulder-flexion',
    level: 'beginner',
    regions: ['shoulder-scapula', 'thoracic-spine', 'neck'],
    timing: ['dedicated', 'pre-workout'],
    estimatedMinutes: 9,
    equipment: ['wall', 'band', 'chair'],
    items: [
      { ref: 'wall-angel', prescription: reps(2, 8, false, 15) },
      { ref: 'seated-thoracic-rotation', prescription: reps(1, 8, true, 5) },
      { ref: 'deep-neck-flexor-hold', prescription: hold(3, 15, false, 10) },
      { ref: 'prone-external-rotation', prescription: reps(2, 10, true, 15) },
      { ref: 'band-face-pull', prescription: reps(2, 12, false, 15) },
      { ref: '90-90-breathing', prescription: breaths(1, 12) },
    ],
    safetyNotes: SAFE,
    evidenceLevel: 'limited',
  }),
]
