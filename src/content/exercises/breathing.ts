import type { Exercise } from '../../domain/exercise/types'

export const breathingExercises: Exercise[] = [
  {
    id: 'breathing-360',
    slug: 'breathing-360',
    version: 1,
    name: {
      es: 'Respiración 360°',
      ca: 'Respiració 360°',
      en: '360° breathing',
    },
    aliases: ['respiración diafragmática', 'respiración lenta'],
    summary: {
      es: 'Respiración diafragmática para bajar la activación y relajar.',
    },
    regions: ['full-body'],
    movements: ['breathing'],
    methods: ['breathing'],
    goals: ['recovery', 'general-mobility'],
    sports: ['crossfit', 'kickboxing', 'mma', 'hiking'],
    timing: ['morning', 'night', 'post-workout'],
    equipment: ['none'],
    instructions: {
      es: [
        'Coloca una mano en el pecho y otra en el abdomen.',
        'Inhala llevando el aire al abdomen y a los costados.',
        'Exhala lento y alarga la espiración.',
      ],
    },
    cues: {
      es: ['Costillas 360°.', 'Sin forzar la respiración.'],
    },
    commonMistakes: {
      es: ['Elevar los hombros.', 'Aguantar la respiración.'],
    },
    regressions: [],
    progressions: [],
    stopSignals: {
      es: ['Mareo o dificultad para respirar.'],
    },
    contraindicationTags: [],
    defaultPrescription: {
      mode: 'breaths',
      sets: 1,
      value: 5,
      unit: 'breaths',
      perSide: false,
      restSeconds: 0,
      targetRpe: [1, 2],
    },
    evidence: [{ level: 'low' }],
    media: [],
  },
]
