import type { Exercise } from '../../domain/exercise/types'

export const neckExercises: Exercise[] = [
  {
    id: 'chin-tuck',
    slug: 'chin-tuck',
    version: 1,
    name: {
      es: 'Chin tuck',
      ca: 'Chin tuck',
      en: 'Chin tuck',
    },
    aliases: ['retracción cervical'],
    summary: {
      es: 'Control cervical suave. Sin círculos rápidos ni rangos extremos.',
    },
    regions: ['neck'],
    movements: ['rotation'],
    methods: ['isometric'],
    goals: ['neck-control'],
    sports: ['crossfit', 'kickboxing', 'mma'],
    timing: ['morning', 'dedicated'],
    equipment: ['none'],
    instructions: {
      es: [
        'Siéntate o túmbate con la mirada al frente.',
        'Lleva la barbilla hacia dentro como haciendo una papada suave.',
        'Sostén sin forzar y relaja.',
      ],
    },
    cues: {
      es: ['Movimiento pequeño.', 'Hombros relajados.'],
    },
    commonMistakes: {
      es: ['Hacer círculos rápidos.', 'Buscar rango extremo.'],
    },
    regressions: [],
    progressions: [],
    stopSignals: {
      es: [
        'Mareo, hormigueo, dolor irradiado o cefalea inusual.',
        'Cualquier síntoma tras un golpe.',
      ],
    },
    contraindicationTags: ['acute-neck-pain', 'neurological-symptoms'],
    defaultPrescription: {
      mode: 'breaths',
      sets: 2,
      value: 6,
      unit: 'breaths',
      perSide: false,
      restSeconds: 20,
      targetRpe: [1, 3],
    },
    evidence: [{ level: 'expert-practice' }],
    media: [],
  },
]
