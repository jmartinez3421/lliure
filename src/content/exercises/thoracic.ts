import type { Exercise } from '../../domain/exercise/types'

export const thoracicExercises: Exercise[] = [
  {
    id: 'open-book',
    slug: 'open-book',
    version: 1,
    name: {
      es: 'Open book',
      ca: 'Open book',
      en: 'Open book',
    },
    aliases: ['libro abierto'],
    summary: {
      es: 'Rotación torácica en decúbito lateral con la cadera bloqueada.',
    },
    regions: ['thoracic-spine'],
    movements: ['rotation'],
    methods: ['dynamic'],
    goals: ['thoracic-rotation'],
    sports: ['crossfit', 'kickboxing', 'mma', 'hiking'],
    timing: ['morning', 'night', 'pre-combat'],
    equipment: ['none'],
    instructions: {
      es: [
        'Túmbate de lado con las rodillas flexionadas y los brazos juntos.',
        'Abre el brazo de arriba llevándolo hacia el suelo del otro lado.',
        'Vuelve despacio siguiendo el brazo con la mirada.',
      ],
    },
    cues: {
      es: ['Rodillas juntas y quietas.', 'Exhala al abrir.'],
    },
    commonMistakes: {
      es: ['Separar las rodillas.', 'Forzar hasta el dolor.'],
    },
    regressions: [],
    progressions: ['thoracic-rotation-quadruped'],
    stopSignals: {
      es: ['Dolor en el hombro o en la columna.'],
    },
    contraindicationTags: ['acute-shoulder-pain'],
    defaultPrescription: {
      mode: 'reps',
      sets: 2,
      value: 8,
      unit: 'reps',
      perSide: true,
      restSeconds: 15,
      targetRpe: [2, 4],
    },
    evidence: [{ level: 'low' }],
    media: [],
  },
  {
    id: 'thoracic-rotation-quadruped',
    slug: 'thoracic-rotation-quadruped',
    version: 1,
    name: {
      es: 'Rotación torácica en cuadrupedia',
      ca: 'Rotació toràcica en quadrupèdia',
      en: 'Quadruped thoracic rotation',
    },
    aliases: ['thread the needle', 'rotación en cuadrupedia'],
    summary: {
      es: 'Rotación torácica activa desde cuadrupedia.',
    },
    regions: ['thoracic-spine', 'shoulder-scapula'],
    movements: ['rotation'],
    methods: ['dynamic'],
    goals: ['thoracic-rotation'],
    sports: ['crossfit', 'kickboxing', 'mma'],
    timing: ['morning', 'pre-crossfit', 'pre-combat'],
    equipment: ['none'],
    instructions: {
      es: [
        'En cuadrupedia, lleva un brazo por debajo del cuerpo.',
        'Rota el tronco siguiendo el brazo hacia el suelo.',
        'Abre después hacia el techo buscando rango.',
      ],
    },
    cues: {
      es: ['Cadera estable.', 'Movimiento desde la zona media.'],
    },
    commonMistakes: {
      es: ['Mover la cadera en exceso.', 'Ir rápido sin control.'],
    },
    regressions: [],
    progressions: ['bench-thoracic-extension'],
    stopSignals: {
      es: ['Dolor en la columna o el hombro.'],
    },
    contraindicationTags: ['acute-shoulder-pain'],
    defaultPrescription: {
      mode: 'reps',
      sets: 2,
      value: 8,
      unit: 'reps',
      perSide: true,
      restSeconds: 15,
      targetRpe: [2, 4],
    },
    evidence: [{ level: 'low' }],
    media: [],
  },
  {
    id: 'bench-thoracic-extension',
    slug: 'bench-thoracic-extension',
    version: 1,
    name: {
      es: 'Extensión torácica en banco',
      ca: 'Extensió toràcica al banc',
      en: 'Bench thoracic extension',
    },
    aliases: ['extensión en rulo'],
    summary: {
      es: 'Extensión torácica sobre un apoyo para mejorar overhead y front rack.',
    },
    regions: ['thoracic-spine'],
    movements: ['overhead'],
    methods: ['static'],
    goals: ['thoracic-extension', 'shoulder-flexion'],
    sports: ['crossfit', 'kickboxing'],
    timing: ['dedicated', 'pre-crossfit'],
    equipment: ['bench'],
    instructions: {
      es: [
        'Apoya la parte media de la espalda sobre el banco con las manos detrás de la cabeza.',
        'Deja caer la cabeza y extiende la zona torácica.',
        'Respira de forma lenta en la posición.',
      ],
    },
    cues: {
      es: ['Costillas abajo.', 'No arquear la lumbar.'],
    },
    commonMistakes: {
      es: ['Archirar toda la columna.', 'Forzar el cuello.'],
    },
    regressions: [],
    progressions: [],
    stopSignals: {
      es: ['Dolor en la columna o mareo.'],
    },
    contraindicationTags: ['acute-low-back-pain', 'acute-neck-pain'],
    defaultPrescription: {
      mode: 'reps',
      sets: 2,
      value: 6,
      unit: 'reps',
      perSide: false,
      restSeconds: 30,
      targetRpe: [2, 4],
    },
    evidence: [{ level: 'low' }],
    media: [],
  },
]
