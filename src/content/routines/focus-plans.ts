import { breaths, hold, reps } from '../exercises/defineExercise'
import { definePlan } from './definePlan'
import { LABELS } from './labels'

const SAFE = {
  es: 'Detente si notas dolor agudo o creciente.',
  ca: 'Atura’t si notes dolor agut o creixent.',
  en: 'Stop if you feel sharp or worsening pain.',
}

/**
 * Sesiones dedicadas para prioridades de la guía que no tenían rutina propia:
 * pie, rodilla, tronco, zona torácica y aterrizajes (ADR 0049).
 */
export const focusPlans = [
  definePlan({
    id: 'foot-ankle-strength-12',
    name: {
      es: 'Pie y tobillo con fuerza',
      ca: 'Peu i turmell amb força',
      en: 'Foot and ankle strength',
    },
    summary: {
      es: 'Arco del pie, tibial y gemelo para apoyos más firmes.',
      ca: 'Arc del peu, tibial i bessó per a suports més ferms.',
      en: 'Foot arch, shin and calf work for steadier footing.',
    },
    kind: 'focus',
    goal: 'ankle-dorsiflexion',
    level: 'beginner',
    regions: ['ankle-foot'],
    timing: ['dedicated'],
    estimatedMinutes: 12,
    equipment: ['wall'],
    items: [
      { ref: 'ankle-circle', prescription: reps(1, 8, true, 5) },
      {
        ref: 'ankle-dorsiflexion-isometric',
        prescription: hold(2, 20, true, 10),
      },
      { ref: 'toe-yoga', prescription: reps(1, 8, true, 5) },
      { ref: 'short-foot-hold', prescription: hold(2, 20, true, 10) },
      { ref: 'tibialis-raises', prescription: reps(2, 15, false, 20) },
      { ref: 'controlled-calf-raise', prescription: reps(2, 12, false, 20) },
      { ref: 'heel-walk', prescription: reps(1, 20, false, 5) },
      { ref: 'soleus-stretch', prescription: hold(1, 40, true, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'knee-strength-15',
    name: {
      es: 'Rodilla: fuerza y control',
      ca: 'Genoll: força i control',
      en: 'Knee strength and control',
    },
    summary: {
      es: 'Cuádriceps, isquios y aductores con bajadas lentas.',
      ca: 'Quàdriceps, isquios i adductors amb baixades lentes.',
      en: 'Quads, hamstrings and adductors with slow lowering.',
    },
    kind: 'focus',
    goal: 'knee-control',
    level: 'intermediate',
    regions: ['knee', 'hip-adductors', 'ankle-foot'],
    timing: ['dedicated'],
    estimatedMinutes: 13,
    equipment: ['wall', 'band', 'box'],
    items: [
      { ref: 'knee-to-wall', prescription: reps(1, 10, true, 5) },
      { ref: 'glute-bridge-march', prescription: reps(1, 10, true, 10) },
      { ref: 'terminal-knee-extension', prescription: hold(2, 20, true, 15) },
      {
        ref: 'adductor-squeeze-isometric',
        prescription: hold(2, 25, false, 15),
      },
      { ref: 'step-down-slow', prescription: reps(2, 6, true, 30) },
      { ref: 'hamstring-walkout', prescription: reps(2, 6, false, 30) },
      { ref: 'reverse-nordic', prescription: reps(2, 6, false, 45) },
      { ref: 'couch-stretch', prescription: hold(1, 40, true, 0) },
    ],
    safetyNotes: {
      es: 'Empieza con poco recorrido. Déjalo para otro día si mañana compites o entrenas fuerte.',
      ca: 'Comença amb poc recorregut. Deixa-ho per a un altre dia si demà competeixes o entrenes fort.',
      en: 'Start with a short range. Save it for another day if you compete or train hard tomorrow.',
    },
  }),

  definePlan({
    id: 'core-trunk-12',
    name: {
      es: 'Tronco estable',
      ca: 'Tronc estable',
      en: 'Steady trunk',
    },
    summary: {
      es: 'Aguantar sin girar ni hundirse: antirrotación, plancha lateral y paseo con peso.',
      ca: 'Aguantar sense girar ni enfonsar-se: antirotació, planxa lateral i passeig amb pes.',
      en: 'Hold without twisting or sagging: anti-rotation, side plank and loaded walks.',
    },
    kind: 'focus',
    goal: 'general-mobility',
    level: 'intermediate',
    regions: ['full-body', 'thoracic-spine', 'hip-adductors'],
    timing: ['dedicated'],
    estimatedMinutes: 11,
    equipment: ['band', 'bench', 'dumbbell'],
    items: [
      { ref: 'cat-camel', prescription: reps(1, 8, false, 5) },
      {
        ref: 'half-kneeling-thoracic-rotation',
        prescription: reps(1, 8, true, 5),
      },
      {
        ref: 'dead-bug-breathing',
        prescription: breaths(2, 6, 5),
        phase: 'activate',
      },
      { ref: 'bird-dog-reach', prescription: reps(2, 8, true, 10) },
      { ref: 'pallof-press-hold', prescription: hold(2, 20, true, 15) },
      {
        ref: 'copenhagen-plank-short-lever',
        prescription: hold(2, 15, true, 20),
      },
      { ref: 'farmer-carry', prescription: hold(2, 35, false, 20) },
      { ref: 'crocodile-breathing', prescription: breaths(1, 10) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'thoracic-mobility-10',
    name: {
      es: 'Espalda alta con movimiento',
      ca: 'Esquena alta amb moviment',
      en: 'Upper-back mobility',
    },
    summary: {
      es: 'Extensión y rotación torácica, con un final de control escapular.',
      ca: 'Extensió i rotació toràcica, amb un final de control escapular.',
      en: 'Thoracic extension and rotation, finishing with scapular control.',
    },
    kind: 'focus',
    goal: 'thoracic-extension',
    level: 'beginner',
    regions: ['thoracic-spine', 'shoulder-scapula'],
    timing: ['dedicated'],
    estimatedMinutes: 9,
    equipment: ['foam-roller', 'wall'],
    items: [
      { ref: 'foam-roller-thoracic', prescription: hold(1, 60, false, 5) },
      { ref: 'thoracic-windmill', prescription: reps(2, 8, true, 5) },
      { ref: 'wall-thoracic-extension', prescription: hold(2, 30, false, 5) },
      {
        ref: 'half-kneeling-thoracic-rotation',
        prescription: reps(1, 8, true, 5),
      },
      { ref: 'wall-angel', prescription: reps(2, 8, false, 5) },
      { ref: 'prone-y-t-w', prescription: reps(2, 8, false, 15) },
      { ref: 'crocodile-breathing', prescription: breaths(1, 10) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'landing-control-12',
    name: {
      es: 'Aterrizajes y frenadas',
      ca: 'Aterratges i frenades',
      en: 'Landings and braking',
    },
    summary: {
      es: 'Aprende a caer, fijar y cambiar de dirección, de menos a más.',
      ca: 'Aprèn a caure, fixar i canviar de direcció, de menys a més.',
      en: 'Learn to land, stick and change direction, building up gradually.',
    },
    kind: 'focus',
    goal: 'knee-control',
    level: 'intermediate',
    regions: ['knee', 'ankle-foot'],
    timing: ['dedicated'],
    estimatedMinutes: 12,
    equipment: ['box', 'wall'],
    items: [
      { ...LABELS.warmUp, prescription: hold(1, 90, false, 5) },
      {
        ref: 'bent-knee-soleus-mobilization',
        prescription: reps(1, 10, true, 5),
      },
      {
        ref: 'single-leg-balance-reach',
        prescription: reps(1, 5, true, 5),
        phase: 'activate',
      },
      { ref: 'step-down-slow', prescription: reps(2, 5, true, 20) },
      { ref: 'snap-down-to-stick', prescription: reps(2, 5, false, 20) },
      { ref: 'drop-landing-stick', prescription: reps(2, 5, false, 30) },
      { ref: 'lateral-bound-stick', prescription: reps(2, 4, true, 30) },
      {
        ref: 'change-of-direction-brake-step',
        prescription: reps(2, 4, true, 30),
      },
      { ref: 'gastrocnemius-stretch', prescription: hold(1, 30, true, 0) },
    ],
    safetyNotes: {
      es: 'Pocas repeticiones y bien hechas. No lo hagas con dolor ni el día después de saltar mucho.',
      ca: 'Poques repeticions i ben fetes. No ho facis amb dolor ni l’endemà de saltar molt.',
      en: 'Few, clean reps. Skip it if you are in pain or jumped a lot the day before.',
    },
  }),
]
