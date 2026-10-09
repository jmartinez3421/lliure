import type { Exercise } from '../../domain/exercise/types'

export const wristExercises: Exercise[] = [
  {
    id: 'wrist-car',
    slug: 'wrist-car',
    version: 1,
    name: {
      es: 'CAR de muñeca',
      ca: 'CAR de canell',
      en: 'Wrist CAR',
    },
    aliases: ['círculos de muñeca'],
    summary: {
      es: 'Exploración activa del rango de muñeca en ambas direcciones.',
    },
    regions: ['wrist-elbow'],
    movements: ['rotation'],
    methods: ['car'],
    goals: ['wrist-extension'],
    sports: ['crossfit', 'mma'],
    timing: ['morning', 'pre-crossfit'],
    equipment: ['none'],
    instructions: {
      es: [
        'Con el brazo apoyado, dibuja círculos lentos con la muñeca.',
        'Recorre flexión, extensión y desviaciones.',
        'Hazlo en ambos sentidos.',
      ],
    },
    cues: {
      es: ['Movimiento lento.', 'Sin dolor en la muñeca.'],
    },
    commonMistakes: {
      es: ['Ir rápido.', 'Mover el codo en lugar de la muñeca.'],
    },
    regressions: [],
    progressions: [],
    stopSignals: {
      es: ['Dolor o pinchazo en la muñeca.'],
    },
    contraindicationTags: ['acute-wrist-pain'],
    defaultPrescription: {
      mode: 'reps',
      sets: 2,
      value: 6,
      unit: 'reps',
      perSide: true,
      restSeconds: 15,
      targetRpe: [2, 3],
    },
    evidence: [{ level: 'expert-practice' }],
    media: [],
  },
]
