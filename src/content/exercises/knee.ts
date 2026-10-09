import type { Exercise } from '../../domain/exercise/types'

export const kneeExercises: Exercise[] = [
  {
    id: 'reverse-nordic',
    slug: 'reverse-nordic',
    version: 1,
    name: {
      es: 'Reverse Nordic',
      ca: 'Reverse Nordic',
      en: 'Reverse Nordic',
    },
    aliases: ['nórdico inverso'],
    summary: {
      es: 'Trabajo excéntrico de cuádriceps para capacidad y control de rodilla.',
    },
    regions: ['knee'],
    movements: ['hinge', 'landing'],
    methods: ['eccentric'],
    goals: ['knee-control', 'end-range-strength'],
    sports: ['crossfit', 'kickboxing', 'mma'],
    timing: ['dedicated'],
    equipment: ['none'],
    instructions: {
      es: [
        'De rodillas, con el cuerpo recto desde la rodilla.',
        'Inclínate hacia atrás de forma lenta controlando el descenso.',
        'Vuelve ayudándote de las manos si lo necesitas.',
      ],
    },
    cues: {
      es: ['Cadera extendida.', 'Descenso lento y controlado.'],
    },
    commonMistakes: {
      es: [
        'Romper la línea de cadera.',
        'Bajar más de lo que puedes controlar.',
      ],
    },
    regressions: [],
    progressions: [],
    stopSignals: {
      es: ['Dolor en la rodilla o en el tendón rotuliano.'],
    },
    contraindicationTags: ['acute-knee-pain', 'patellar-tendinopathy-flare'],
    defaultPrescription: {
      mode: 'reps',
      sets: 2,
      value: 6,
      unit: 'reps',
      perSide: false,
      restSeconds: 60,
      tempo: '3-1-1',
      targetRpe: [4, 6],
    },
    evidence: [{ level: 'moderate' }],
    media: [],
  },
]
