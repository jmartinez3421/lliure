import type { TrainingProgram } from '../../domain/program/types'

/**
 * Programas de varias semanas. Referencian **rutinas existentes** por id (no
 * duplican contenido). Son movilidad/preparación/recuperación, nunca
 * rehabilitación. Validados en build (`content:validate`).
 */
export const programs: TrainingProgram[] = [
  {
    id: 'program-ankle-squat',
    version: 1,
    title: {
      es: 'Tobillo y sentadilla',
      ca: 'Turmell i esquat',
      en: 'Ankle and squat',
    },
    summary: {
      es: 'Seis semanas para ganar dorsiflexión y control en la sentadilla.',
      ca: 'Sis setmanes per guanyar dorsiflexió i control a l’esquat.',
      en: 'Six weeks to gain dorsiflexion and squat control.',
    },
    goal: 'ankle-dorsiflexion',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    eligibility: {
      sports: ['running', 'hiking', 'basketball', 'football', 'weightlifting'],
    },
    blocks: [
      {
        id: 'ankle-base',
        focusKey: 'programs.focus.ankleBase',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['ankle-12', 'pre-running', 'ramp-universal'],
      },
      {
        id: 'ankle-strength',
        focusKey: 'programs.focus.ankleStrength',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['strength-lower', 'pre-hiking', 'ramp-universal'],
      },
    ],
    progressionRules: [
      {
        variable: 'volume',
        reasonKey: 'programs.progression.volume',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 6,
    outcomeMeasures: ['knee-to-wall'],
  },
  {
    id: 'program-overhead-scapula',
    version: 1,
    title: {
      es: 'Overhead y escápula',
      ca: 'Overhead i escàpula',
      en: 'Overhead and scapula',
    },
    summary: {
      es: 'Seis semanas para mejorar flexión de hombro y control escapular.',
      ca: 'Sis setmanes per millorar flexió de muscle i control escapular.',
      en: 'Six weeks to improve shoulder flexion and scapular control.',
    },
    goal: 'shoulder-flexion',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    eligibility: {
      sports: [
        'swimming',
        'crossfit',
        'volleyball',
        'weightlifting',
        'gymnastics',
      ],
    },
    blocks: [
      {
        id: 'overhead-base',
        focusKey: 'programs.focus.overheadBase',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'overhead-shoulder',
          'shoulder-posterior-12',
          'ramp-universal',
        ],
      },
      {
        id: 'overhead-strength',
        focusKey: 'programs.focus.overheadStrength',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'overhead-front-rack-12',
          'swim-dryland',
          'ramp-universal',
        ],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 6,
    outcomeMeasures: ['shoulder-flexion-wall'],
  },
  {
    id: 'program-hip-rotation',
    version: 1,
    title: {
      es: 'Cadera y rotación',
      ca: 'Maluc i rotació',
      en: 'Hip and rotation',
    },
    summary: {
      es: 'Seis semanas para rotación de cadera y longitud de aductores.',
      ca: 'Sis setmanes per rotació de maluc i longitud d’adductors.',
      en: 'Six weeks for hip rotation and adductor length.',
    },
    goal: 'hip-rotation',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    eligibility: {
      sports: ['football', 'hockey', 'mma', 'kickboxing', 'bjj'],
    },
    blocks: [
      {
        id: 'hip-base',
        focusKey: 'programs.focus.hipBase',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['hip-kicks-15', 'pre-striking', 'ramp-universal'],
      },
      {
        id: 'hip-strength',
        focusKey: 'programs.focus.hipStrength',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['pre-football', 'posterior-chain-13', 'ramp-universal'],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 6,
    outcomeMeasures: ['hip-90-90-active-rotation', 'adductor-squeeze'],
  },
  {
    id: 'program-morning-sleep',
    version: 1,
    title: {
      es: 'Mañana y antes de dormir',
      ca: 'Matí i abans de dormir',
      en: 'Morning and before sleep',
    },
    summary: {
      es: 'Cuatro semanas de mantenimiento: activación suave y descanso.',
      ca: 'Quatre setmanes de manteniment: activació suau i descans.',
      en: 'Four weeks of maintenance: gentle activation and rest.',
    },
    goal: 'general-mobility',
    durationWeeks: 4,
    sessionsPerWeek: 4,
    eligibility: {},
    blocks: [
      {
        id: 'morning-sleep',
        focusKey: 'programs.focus.maintenance',
        weeks: 4,
        sessionsPerWeek: 4,
        kind: 'maintenance',
        routineIds: ['morning-brief', 'before-sleep', 'breathing-reset-6'],
      },
    ],
    progressionRules: [],
    outcomeMeasures: [],
  },
  {
    id: 'program-travel',
    version: 1,
    title: {
      es: 'Viaje sin material',
      ca: 'Viatge sense material',
      en: 'Travel, no equipment',
    },
    summary: {
      es: 'Cuatro semanas sin material para mantener la movilidad.',
      ca: 'Quatre setmanes sense material per mantenir la mobilitat.',
      en: 'Four weeks with no equipment to maintain mobility.',
    },
    goal: 'general-mobility',
    durationWeeks: 4,
    sessionsPerWeek: 3,
    eligibility: { equipment: ['none'] },
    blocks: [
      {
        id: 'travel',
        focusKey: 'programs.focus.maintenance',
        weeks: 4,
        sessionsPerWeek: 3,
        kind: 'maintenance',
        routineIds: [
          'travel-no-equipment',
          'full-body-reset',
          'recovery-soft-15',
        ],
      },
    ],
    progressionRules: [],
    outcomeMeasures: [],
  },
  {
    id: 'program-posterior-chain',
    version: 1,
    title: {
      es: 'Cadena posterior y control',
      ca: 'Cadena posterior i control',
      en: 'Posterior chain and control',
    },
    summary: {
      es: 'Seis semanas de isquios, aductores y tobillo con control.',
      ca: 'Sis setmanes d’isquios, adductors i turmell amb control.',
      en: 'Six weeks of hamstrings, adductors and ankle control.',
    },
    goal: 'knee-control',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    eligibility: {
      sports: ['football', 'running', 'basketball', 'hiking', 'rugby'],
    },
    blocks: [
      {
        id: 'posterior-base',
        focusKey: 'programs.focus.hipBase',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'posterior-chain-resilience-20',
          'posterior-chain-13',
          'ramp-universal',
        ],
      },
      {
        id: 'posterior-strength',
        focusKey: 'programs.focus.hipStrength',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['strength-lower', 'pre-running', 'post-run'],
      },
    ],
    progressionRules: [
      {
        variable: 'volume',
        reasonKey: 'programs.progression.volume',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 6,
    outcomeMeasures: ['knee-to-wall', 'single-leg-balance'],
  },
  {
    id: 'program-overhead-neck',
    version: 1,
    title: {
      es: 'Overhead y cuello',
      ca: 'Overhead i coll',
      en: 'Overhead and neck',
    },
    summary: {
      es: 'Seis semanas de escápula, manguito y control cervical.',
      ca: 'Sis setmanes d’escàpula, manegot i control cervical.',
      en: 'Six weeks of scapula, cuff and cervical control.',
    },
    goal: 'shoulder-flexion',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    eligibility: {
      sports: [
        'swimming',
        'volleyball',
        'tennis',
        'padel',
        'climbing',
        'crossfit',
      ],
    },
    blocks: [
      {
        id: 'overhead-base',
        focusKey: 'programs.focus.overheadBase',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'overhead-neck-reset-10',
          'overhead-shoulder',
          'ramp-universal',
        ],
      },
      {
        id: 'overhead-strength',
        focusKey: 'programs.focus.overheadStrength',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'overhead-front-rack-12',
          'swim-dryland',
          'shoulder-posterior-12',
        ],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 6,
    outcomeMeasures: ['shoulder-flexion-wall'],
  },
  {
    id: 'program-racket-rotation',
    version: 1,
    title: {
      es: 'Raqueta: hombro y rotación',
      ca: 'Raqueta: espatlla i rotació',
      en: 'Racket: shoulder and rotation',
    },
    summary: {
      es: 'Seis semanas de hombro, tórax y muñeca para tenis, pádel o bádminton.',
      ca: 'Sis setmanes d’espatlla, tòrax i canell per a tennis, pàdel o bàdminton.',
      en: 'Six weeks of shoulder, thorax and wrist for tennis, padel or badminton.',
    },
    goal: 'shoulder-external-rotation',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    eligibility: {
      sports: ['tennis', 'padel', 'badminton', 'golf'],
    },
    blocks: [
      {
        id: 'racket-base',
        focusKey: 'programs.focus.overheadBase',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['overhead-neck-reset-10', 'pre-racket', 'ramp-universal'],
      },
      {
        id: 'racket-strength',
        focusKey: 'programs.focus.overheadStrength',
        weeks: 3,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['shoulder-posterior-12', 'wrist-grip-20', 'pre-golf'],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 6,
    outcomeMeasures: ['shoulder-external-rotation', 'shoulder-flexion-wall'],
  },
]
