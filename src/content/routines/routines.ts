import type { RoutineTemplate } from '../../domain/routine/types'

export const routines: RoutineTemplate[] = [
  {
    id: 'morning-7',
    slug: 'morning-7',
    version: 1,
    name: {
      es: 'Mañana 7 min',
      ca: 'Matí 7 min',
      en: 'Morning 7 min',
    },
    summary: {
      es: 'Quitar rigidez y recuperar movimiento al empezar el día.',
    },
    kind: 'morning',
    regions: ['full-body', 'thoracic-spine', 'hip-adductors', 'ankle-foot'],
    timing: ['morning'],
    estimatedMinutes: 7,
    equipment: ['none', 'wall'],
    items: [
      {
        kind: 'label',
        label: {
          es: 'Respiración 360°',
          ca: 'Respiració 360°',
          en: '360° breathing',
        },
        prescription: {
          mode: 'breaths',
          sets: 1,
          value: 5,
          unit: 'breaths',
          perSide: false,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Cat–camel segmentado',
          ca: 'Cat–camel segmentat',
          en: 'Segmented cat–camel',
        },
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'thoracic-rotation-quadruped',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 5,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'hip-90-90-switch',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'knee-to-wall',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Deep squat pry asistido',
          ca: 'Deep squat pry assistit',
          en: 'Assisted deep squat pry',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 40,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'shoulder-car',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 2,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'wrist-car',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 2,
          unit: 'reps',
          perSide: true,
        },
      },
    ],
    evidence: [{ level: 'low' }],
    safetyNotes: {
      es: ['No persigas máximos nada más levantarte; busca movimiento cómodo.'],
    },
  },
  {
    id: 'night-10',
    slug: 'night-10',
    version: 1,
    name: {
      es: 'Noche 10 min',
      ca: 'Nit 10 min',
      en: 'Night 10 min',
    },
    summary: {
      es: 'Relajación y hábito con movimiento lento y respiración.',
    },
    kind: 'night',
    regions: ['full-body', 'hip-adductors', 'thoracic-spine', 'ankle-foot'],
    timing: ['night'],
    estimatedMinutes: 10,
    equipment: ['none', 'wall'],
    items: [
      {
        kind: 'label',
        label: {
          es: 'Respiración lenta',
          ca: 'Respiració lenta',
          en: 'Slow breathing',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 120,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'open-book',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: "Child's pose lateral",
          ca: "Child's pose lateral",
          en: "Side child's pose",
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 30,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'couch-stretch',
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 40,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'adductor-rock-back',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Sostén 90/90',
          ca: 'Sosteniment 90/90',
          en: '90/90 hold',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 40,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'soleus-stretch',
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 30,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Supine twist cómodo',
          ca: 'Supine twist còmode',
          en: 'Comfortable supine twist',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 30,
          unit: 'seconds',
          perSide: true,
        },
      },
    ],
    evidence: [{ level: 'low' }],
    safetyNotes: {
      es: ['Evita explosivos, dolor y alta activación antes de dormir.'],
    },
  },
  {
    id: 'pre-crossfit-8',
    slug: 'pre-crossfit-8',
    version: 1,
    name: {
      es: 'Pre-CrossFit 8 min',
      ca: 'Pre-CrossFit 8 min',
      en: 'Pre-CrossFit 8 min',
    },
    summary: {
      es: 'Preparar el WOD con un bloque extra de 5–8 minutos para limitaciones personales.',
    },
    kind: 'pre-crossfit',
    regions: [
      'hip-adductors',
      'thoracic-spine',
      'shoulder-scapula',
      'ankle-foot',
    ],
    timing: ['pre-crossfit'],
    estimatedMinutes: 8,
    equipment: ['none', 'wall'],
    items: [
      {
        kind: 'label',
        label: {
          es: 'Raise (remo, bici, cuerda o desplazamientos)',
          ca: 'Raise (remo, bici, corda o desplaçaments)',
          en: 'Raise (row, bike, rope or locomotion)',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 90,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'knee-to-wall',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'cossack-squat',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 5,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'thoracic-rotation-quadruped',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'wall-slide-liftoff',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Goblet squat pausada ligera',
          ca: 'Goblet squat pausat lleuger',
          en: 'Light paused goblet squat',
        },
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 5,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Dos series específicas de aproximación',
          ca: "Dues sèries específiques d'aproximació",
          en: 'Two specific ramp-up sets',
        },
      },
    ],
    evidence: [{ level: 'moderate' }],
    safetyNotes: {
      es: [
        'Adapta el bloque al tipo de sesión: squat, hinge, halterofilia, overhead, gimnasia o conditioning.',
        'No dupliques el calentamiento del coach.',
      ],
    },
  },
  {
    id: 'pre-combat-10',
    slug: 'pre-combat-10',
    version: 1,
    name: {
      es: 'Pre-kickboxing/MMA 10 min',
      ca: 'Pre-kickboxing/MMA 10 min',
      en: 'Pre-kickboxing/MMA 10 min',
    },
    summary: {
      es: 'Calentamiento activo, específico y progresivo para combate.',
    },
    kind: 'pre-combat',
    regions: [
      'hip-adductors',
      'thoracic-spine',
      'shoulder-scapula',
      'ankle-foot',
    ],
    timing: ['pre-combat'],
    estimatedMinutes: 10,
    equipment: ['none'],
    items: [
      {
        kind: 'label',
        label: {
          es: 'Desplazamientos y shadowboxing',
          ca: 'Desplaçaments i shadowboxing',
          en: 'Locomotion and shadowboxing',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 120,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Pogo suave y pivotes',
          ca: 'Pogo suau i pivots',
          en: 'Light pogo and pivots',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 25,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'hip-90-90-switch',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'adductor-rock-back',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Leg swings controlados',
          ca: 'Leg swings controlats',
          en: 'Controlled leg swings',
        },
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'hip-airplane',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 4,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Rotación torácica y golpes progresivos',
          ca: 'Rotació toràcica i cops progressius',
          en: 'Thoracic rotation and progressive strikes',
        },
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Patadas técnicas al 40 %, 60 % y 80 %',
          ca: 'Puntades tècniques al 40 %, 60 % i 80 %',
          en: 'Technical kicks at 40%, 60% and 80%',
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Sprawls / cambios de nivel (si corresponde)',
          ca: 'Sprawls / canvis de nivell (si escau)',
          en: 'Sprawls / level changes (if applicable)',
        },
      },
    ],
    evidence: [{ level: 'moderate' }],
    safetyNotes: {
      es: ['Evita patadas máximas en frío y PNF intenso antes de combatir.'],
    },
  },
  {
    id: 'ankle-12',
    slug: 'ankle-12',
    version: 1,
    name: {
      es: 'Tobillo 12 min',
      ca: 'Turmell 12 min',
      en: 'Ankle 12 min',
    },
    summary: {
      es: 'Sesión específica de dorsiflexión y fuerza de tobillo y pie.',
    },
    kind: 'focus',
    regions: ['ankle-foot'],
    timing: ['dedicated'],
    estimatedMinutes: 12,
    equipment: ['none', 'wall', 'foam-roller'],
    items: [
      {
        kind: 'label',
        label: {
          es: 'Foam rolling opcional',
          ca: 'Foam rolling opcional',
          en: 'Optional foam rolling',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 45,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'knee-to-wall',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 10,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'soleus-stretch',
        prescription: {
          mode: 'duration',
          sets: 2,
          value: 30,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Split squat con avance de rodilla',
          ca: 'Split squat amb avanç de genoll',
          en: 'Split squat with knee forward',
        },
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Calf raise desde déficit (excéntrica 3 s)',
          ca: 'Calf raise des de dèficit (excèntrica 3 s)',
          en: 'Deficit calf raise (3 s eccentric)',
        },
        prescription: {
          mode: 'reps',
          sets: 3,
          value: 8,
          unit: 'reps',
          perSide: true,
          tempo: '3-1-1',
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Tibialis raise',
          ca: 'Tibialis raise',
          en: 'Tibialis raise',
        },
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 15,
          unit: 'reps',
          perSide: false,
        },
      },
    ],
    evidence: [{ level: 'moderate' }],
    safetyNotes: {
      es: [
        'Progresa el trabajo excéntrico de forma lenta para controlar las agujetas.',
      ],
    },
  },
  {
    id: 'hip-kicks-15',
    slug: 'hip-kicks-15',
    version: 1,
    name: {
      es: 'Cadera para patadas 15 min',
      ca: 'Maluc per a puntades 15 min',
      en: 'Hip for kicks 15 min',
    },
    summary: {
      es: 'Rango y fuerza de cadera y aductores orientados a patadas.',
    },
    kind: 'focus',
    regions: ['hip-adductors', 'ankle-foot'],
    timing: ['dedicated'],
    estimatedMinutes: 15,
    equipment: ['none'],
    items: [
      {
        kind: 'exercise',
        exerciseId: 'hip-90-90-switch',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 6,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'cossack-squat',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'adductor-rock-back',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 8,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Split squat profundo',
          ca: 'Split squat profund',
          en: 'Deep split squat',
        },
        prescription: {
          mode: 'reps',
          sets: 3,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'hip-90-90-lift-off',
        prescription: {
          mode: 'reps',
          sets: 3,
          value: 5,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Elevación activa de pierna',
          ca: 'Elevació activa de cama',
          en: 'Active straight leg raise',
        },
        prescription: {
          mode: 'reps',
          sets: 3,
          value: 5,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'couch-stretch',
        prescription: {
          mode: 'duration',
          sets: 2,
          value: 30,
          unit: 'seconds',
          perSide: true,
        },
      },
    ],
    evidence: [{ level: 'moderate' }],
    safetyNotes: {
      es: ['No acumules gran volumen excéntrico antes de una sesión clave.'],
    },
  },
  {
    id: 'overhead-front-rack-12',
    slug: 'overhead-front-rack-12',
    version: 1,
    name: {
      es: 'Overhead/front rack 12 min',
      ca: 'Overhead/front rack 12 min',
      en: 'Overhead/front rack 12 min',
    },
    summary: {
      es: 'Torácica, escápula y rotación externa para overhead y front rack.',
    },
    kind: 'focus',
    regions: ['thoracic-spine', 'shoulder-scapula', 'wrist-elbow'],
    timing: ['dedicated', 'pre-crossfit'],
    estimatedMinutes: 12,
    equipment: ['none', 'bench', 'band', 'bar'],
    items: [
      {
        kind: 'exercise',
        exerciseId: 'bench-thoracic-extension',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 6,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'open-book',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'wall-slide-liftoff',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 8,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'scapular-pull-up',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 8,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'band-external-rotation',
        prescription: {
          mode: 'reps',
          sets: 2,
          value: 12,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Front-rack stretch suave',
          ca: 'Front-rack stretch suau',
          en: 'Gentle front-rack stretch',
        },
        prescription: {
          mode: 'duration',
          sets: 2,
          value: 25,
          unit: 'seconds',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Overhead carry ligero',
          ca: 'Overhead carry lleuger',
          en: 'Light overhead carry',
        },
        prescription: {
          mode: 'distance',
          sets: 3,
          value: 20,
          unit: 'meters',
          perSide: false,
        },
      },
    ],
    evidence: [{ level: 'low' }],
    safetyNotes: {
      es: ['Mantén las costillas abajo y evita compensar con la lumbar.'],
    },
  },
  {
    id: 'recovery-soft-15',
    slug: 'recovery-soft-15',
    version: 1,
    name: {
      es: 'Recuperación suave 15 min',
      ca: 'Recuperació suau 15 min',
      en: 'Gentle recovery 15 min',
    },
    summary: {
      es: 'Movimiento relajante, no reparación acelerada.',
    },
    kind: 'recovery',
    regions: ['full-body'],
    timing: ['post-workout', 'night'],
    estimatedMinutes: 15,
    equipment: ['none'],
    items: [
      {
        kind: 'label',
        label: {
          es: 'Caminata o bici suave',
          ca: 'Caminada o bici suau',
          en: 'Walk or easy bike',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 240,
          unit: 'seconds',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'shoulder-car',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 3,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'wrist-car',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 5,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'hip-90-90-switch',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: false,
        },
      },
      {
        kind: 'exercise',
        exerciseId: 'open-book',
        prescription: {
          mode: 'reps',
          sets: 1,
          value: 6,
          unit: 'reps',
          perSide: true,
        },
      },
      {
        kind: 'label',
        label: {
          es: 'Respiración lenta',
          ca: 'Respiració lenta',
          en: 'Slow breathing',
        },
        prescription: {
          mode: 'duration',
          sets: 1,
          value: 180,
          unit: 'seconds',
          perSide: false,
        },
      },
    ],
    evidence: [{ level: 'low' }],
    safetyNotes: {
      es: [
        'Etiquétalo como movimiento relajante; no promete recuperación acelerada.',
      ],
    },
  },
]
