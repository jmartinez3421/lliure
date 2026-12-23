import type { TrainingProgram } from '../../domain/program/types'

/**
 * Programas de varias semanas. Referencian **rutinas existentes** por id (no
 * duplican contenido). Son movilidad/preparación/recuperación, nunca
 * rehabilitación. Validados en build (`content:validate`).
 */
export const programs: TrainingProgram[] = [
  {
    id: 'program-ankle-squat',
    version: 2,
    legacyRoutineIds: ['pre-running', 'pre-hiking', 'ramp-universal'],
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
        routineIds: ['ankle-12', 'full-body-reset', 'foot-ankle-strength-12'],
      },
      {
        id: 'ankle-strength',
        focusKey: 'programs.focus.ankleStrength',
        weeks: 2,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'strength-lower',
          'hip-kicks-15',
          'foot-ankle-strength-12',
        ],
      },
      {
        id: 'ankle-deload',
        focusKey: 'programs.focus.deload',
        weeks: 1,
        sessionsPerWeek: 3,
        kind: 'micro',
        routineIds: ['morning-brief', 'recovery-soft-15', 'post-hiking'],
      },
    ],
    progressionRules: [
      {
        variable: 'volume',
        reasonKey: 'programs.progression.volume',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 5,
    outcomeMeasures: ['knee-to-wall'],
  },
  {
    id: 'program-overhead-scapula',
    version: 2,
    legacyRoutineIds: ['ramp-universal'],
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
          'thoracic-mobility-10',
        ],
      },
      {
        id: 'overhead-strength',
        focusKey: 'programs.focus.overheadStrength',
        weeks: 2,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'overhead-front-rack-12',
          'swim-dryland',
          'strength-upper',
        ],
      },
      {
        id: 'overhead-deload',
        focusKey: 'programs.focus.deload',
        weeks: 1,
        sessionsPerWeek: 3,
        kind: 'micro',
        routineIds: ['neck-desk-7', 'recovery-soft-15', 'morning-brief'],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 5,
    outcomeMeasures: ['shoulder-flexion-wall'],
  },
  {
    id: 'program-hip-rotation',
    version: 2,
    legacyRoutineIds: ['pre-striking', 'pre-football', 'ramp-universal'],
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
        routineIds: [
          'hip-kicks-15',
          'travel-no-equipment',
          'posterior-chain-13',
        ],
      },
      {
        id: 'hip-strength',
        focusKey: 'programs.focus.hipStrength',
        weeks: 2,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['hip-kicks-15', 'strength-lower', 'hip-knee-control-25'],
      },
      {
        id: 'hip-deload',
        focusKey: 'programs.focus.deload',
        weeks: 1,
        sessionsPerWeek: 3,
        kind: 'micro',
        routineIds: ['morning-7', 'recovery-soft-15', 'post-run'],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 5,
    outcomeMeasures: ['hip-90-90-active-rotation', 'adductor-squeeze'],
  },
  {
    id: 'program-morning-sleep',
    version: 2,
    legacyRoutineIds: ['breathing-reset-6'],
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
        routineIds: ['morning-brief', 'before-sleep', 'morning-7', 'night-10'],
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
    version: 2,
    legacyRoutineIds: ['pre-running', 'ramp-universal'],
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
          'posterior-chain-13',
          'strength-lower',
          'foot-ankle-strength-12',
        ],
      },
      {
        id: 'posterior-strength',
        focusKey: 'programs.focus.hipStrength',
        weeks: 2,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'posterior-chain-resilience-20',
          'hip-knee-control-25',
          'landing-control-12',
        ],
      },
      {
        id: 'posterior-deload',
        focusKey: 'programs.focus.deload',
        weeks: 1,
        sessionsPerWeek: 3,
        kind: 'micro',
        routineIds: ['post-run', 'recovery-soft-15', 'morning-7'],
      },
    ],
    progressionRules: [
      {
        variable: 'volume',
        reasonKey: 'programs.progression.volume',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 5,
    outcomeMeasures: ['knee-to-wall', 'single-leg-balance'],
  },
  {
    id: 'program-overhead-neck',
    version: 2,
    legacyRoutineIds: ['ramp-universal'],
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
          'thoracic-mobility-10',
        ],
      },
      {
        id: 'overhead-strength',
        focusKey: 'programs.focus.overheadStrength',
        weeks: 2,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: [
          'overhead-front-rack-12',
          'swim-dryland',
          'shoulder-posterior-12',
        ],
      },
      {
        id: 'overhead-deload',
        focusKey: 'programs.focus.deload',
        weeks: 1,
        sessionsPerWeek: 3,
        kind: 'micro',
        routineIds: ['neck-desk-7', 'recovery-soft-15', 'before-sleep'],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 5,
    outcomeMeasures: ['shoulder-flexion-wall'],
  },
  {
    id: 'program-racket-rotation',
    version: 2,
    legacyRoutineIds: ['pre-racket', 'pre-golf', 'ramp-universal'],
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
        routineIds: [
          'overhead-neck-reset-10',
          'thoracic-mobility-10',
          'shoulder-posterior-12',
        ],
      },
      {
        id: 'racket-strength',
        focusKey: 'programs.focus.overheadStrength',
        weeks: 2,
        sessionsPerWeek: 3,
        kind: 'main',
        routineIds: ['strength-upper', 'wrist-grip-20', 'core-trunk-12'],
      },
      {
        id: 'racket-deload',
        focusKey: 'programs.focus.deload',
        weeks: 1,
        sessionsPerWeek: 3,
        kind: 'micro',
        routineIds: ['neck-desk-7', 'recovery-soft-15', 'wrist-forearm-6'],
      },
    ],
    progressionRules: [
      {
        variable: 'active-range',
        reasonKey: 'programs.progression.range',
        everySessions: 6,
      },
    ],
    deloadAfterWeeks: 5,
    outcomeMeasures: ['shoulder-external-rotation', 'shoulder-flexion-wall'],
  },
]
