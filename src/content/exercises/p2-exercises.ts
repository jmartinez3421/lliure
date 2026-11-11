import { breaths, defineExercise, hold, reps } from './defineExercise'

/** Ejercicios P2: complementos de agarre, respiración, cuello y pie. */
export const p2Exercises = [
  defineExercise({
    id: 'finger-extension-band',
    name: {
      es: 'Extensión de dedos con banda',
      ca: 'Extensió de dits amb banda',
      en: 'Band finger extension',
    },
    summary: {
      es: 'Equilibrio de flexores y extensores de los dedos.',
      ca: 'Equilibri de flexors i extensors dels dits.',
      en: 'Balance between finger flexors and extensors.',
    },
    instructions: {
      es: [
        'Coloca una banda alrededor de los dedos.',
        'Abre la mano contra la resistencia.',
        'Vuelve despacio sin soltar la banda.',
      ],
      ca: [
        'Col·loca una banda al voltant dels dits.',
        'Obre la mà contra la resistència.',
        'Torna a poc a poc sense deixar anar la banda.',
      ],
      en: [
        'Place a band around the fingers.',
        'Open the hand against resistance.',
        'Return slowly without letting the band go.',
      ],
    },
    cues: {
      es: ['Muñeca neutra.', 'Movimiento pequeño.'],
      ca: ['Canell neutre.', 'Moviment petit.'],
      en: ['Keep the wrist neutral.', 'Small movement.'],
    },
    mistakes: {
      es: ['Mover la muñeca.', 'Usar una banda demasiado fuerte.'],
      ca: ['Moure el canell.', 'Fer servir una banda massa forta.'],
      en: ['Moving the wrist.', 'Using a band that is too strong.'],
    },
    stopSignals: {
      es: 'Dolor en los dedos o en la muñeca.',
      ca: 'Dolor als dits o al canell.',
      en: 'Finger or wrist pain.',
    },
    regions: ['wrist-elbow'],
    methods: ['loaded-rom'],
    goals: ['wrist-extension', 'end-range-strength'],
    sports: ['climbing', 'tennis', 'padel'],
    timing: ['dedicated'],
    equipment: ['band'],
    media: [
      {
        type: 'image',
        url: '/media/exercises/wrist.svg',
        alt: {
          es: 'Muñeca: flexiona y extiende la mano de forma controlada.',
          ca: 'Canell: flexiona i estén la mà de forma controlada.',
          en: 'Wrist: bend and extend the hand under control.',
        },
      },
    ],
    capacities: ['finger-tendon', 'wrist-hand'],
    actions: ['grab'],
    phases: ['main'],
    complexity: 1,
    impact: 'none',
    unilateral: true,
    prescription: reps(2, 12, true, 20, [2, 4]),
    alternatives: ['finger-tendon-glides', 'wrist-extension-rock'],
    evidenceLevel: 'expert-practice',
  }),

  defineExercise({
    id: 'farmer-carry',
    name: {
      es: 'Paseo del granjero',
      ca: 'Passeig del granger',
      en: 'Farmer carry',
    },
    summary: {
      es: 'Transporte bilateral con agarre y control del tronco.',
      ca: 'Transport bilateral amb agarre i control del tronc.',
      en: 'Bilateral carry with grip and trunk control.',
    },
    instructions: {
      es: [
        'Coge un peso en cada mano.',
        'Camina erguido con pasos cortos.',
        'Mantén el abdomen activo y los hombros estables.',
      ],
      ca: [
        'Agafa un pes a cada mà.',
        'Camina dret amb passos curts.',
        'Mantén l’abdomen actiu i les espatlles estables.',
      ],
      en: [
        'Hold a weight in each hand.',
        'Walk tall with short steps.',
        'Keep the abdomen active and the shoulders stable.',
      ],
    },
    cues: {
      es: ['Costillas abajo.', 'Agarre firme.'],
      ca: ['Costelles avall.', 'Agarre ferm.'],
      en: ['Ribs down.', 'Firm grip.'],
    },
    mistakes: {
      es: ['Inclinar el tronco.', 'Encoger los hombros.'],
      ca: ['Inclinar el tronc.', 'Encon gir les espatlles.'],
      en: ['Leaning the trunk.', 'Shrugging the shoulders.'],
    },
    stopSignals: {
      es: 'Dolor en la espalda, el hombro o el agarre.',
      ca: 'Dolor a l’esquena, a l’espatlla o a l’agarre.',
      en: 'Back, shoulder or grip pain.',
    },
    regions: ['full-body', 'wrist-elbow'],
    methods: ['loaded-rom'],
    goals: ['end-range-strength', 'general-mobility'],
    sports: ['strength-training', 'climbing', 'judo'],
    timing: ['dedicated'],
    equipment: ['dumbbell'],
    media: [
      {
        type: 'image',
        url: '/media/exercises/carry.svg',
        alt: {
          es: 'Paseo con carga: camina con un peso en cada mano.',
          ca: 'Passeig amb càrrega: camina amb un pes a cada mà.',
          en: 'Loaded carry: walk with a weight in each hand.',
        },
      },
    ],
    movements: ['carry'],
    capacities: ['anti-rotation', 'force-transfer', 'wrist-hand'],
    actions: ['carry', 'grab'],
    phases: ['main'],
    complexity: 2,
    impact: 'none',
    unilateral: false,
    prescription: hold(3, 35, false, 45, [4, 6]),
    alternatives: ['overhead-carry', 'bottoms-up-carry'],
    evidenceLevel: 'expert-practice',
  }),

  defineExercise({
    id: 'side-lying-breathing',
    name: {
      es: 'Respiración tumbado de lado',
      ca: 'Respiració estirat de costat',
      en: 'Side-lying breathing',
    },
    summary: {
      es: 'Respiración costal en una posición cómoda.',
      ca: 'Respiració costal en una posició còmoda.',
      en: 'Rib breathing in a comfortable position.',
    },
    instructions: {
      es: [
        'Túmbate de lado con la cabeza apoyada.',
        'Inhala sintiendo cómo se expande la parte de abajo de las costillas.',
        'Exhala largo y relaja el cuello.',
      ],
      ca: [
        'Estira’t de costat amb el cap recolzat.',
        'Inhala sentint com s’expandeix la part de baix de les costelles.',
        'Exhala llarg i relaxa el coll.',
      ],
      en: [
        'Lie on your side with the head supported.',
        'Inhale feeling the lower ribs expand.',
        'Exhale long and relax the neck.',
      ],
    },
    cues: {
      es: ['Costillas laterales.', 'Sin elevar el hombro.'],
      ca: ['Costelles laterals.', 'Sense elevar l’espatlla.'],
      en: ['Side ribs.', 'Do not lift the shoulder.'],
    },
    mistakes: {
      es: ['Respirar solo en el pecho.', 'Forzar la exhalación.'],
      ca: ['Respirar només al pit.', 'Forçar l’exhalació.'],
      en: ['Breathing only in the chest.', 'Forcing the exhale.'],
    },
    stopSignals: {
      es: 'Mareo o falta de aire.',
      ca: 'Mareig o falta d’aire.',
      en: 'Dizziness or shortness of breath.',
    },
    regions: ['full-body', 'thoracic-spine'],
    methods: ['breathing'],
    goals: ['recovery', 'general-mobility'],
    sports: ['general', 'running', 'hiking'],
    timing: ['night', 'dedicated'],
    equipment: ['none'],
    media: [
      {
        type: 'image',
        url: '/media/exercises/breathing.svg',
        alt: {
          es: 'Respiración: expande las costillas al inhalar y recógelas al exhalar.',
          ca: 'Respiració: expandeix les costelles en inhalar i recull-les en exhalar.',
          en: 'Breathing: expand the ribs on the inhale and settle on the exhale.',
        },
      },
    ],
    movements: ['breathing'],
    capacities: ['lumbo-pelvic-control'],
    actions: ['breathing'],
    phases: ['recovery'],
    complexity: 1,
    impact: 'none',
    unilateral: false,
    prescription: breaths(1, 6),
    alternatives: ['breathing-360', '90-90-breathing'],
    evidenceLevel: 'limited',
    sourceId: 'S17',
  }),

  defineExercise({
    id: 'lateral-shuffle-brake',
    name: {
      es: 'Desplazamiento lateral con frenado',
      ca: 'Desplaçament lateral amb frenada',
      en: 'Lateral shuffle with brake',
    },
    summary: {
      es: 'Cambio de dirección controlado y frenado lateral.',
      ca: 'Canvi de direcció controlat i frenada lateral.',
      en: 'Controlled change of direction and lateral braking.',
    },
    instructions: {
      es: [
        'Da dos o tres pasos laterales rápidos.',
        'Frena con el pie de fuera y fija la posición.',
        'Vuelve al centro y repite.',
      ],
      ca: [
        'Fes dos o tres passos laterals ràpids.',
        'Frena amb el peu de fora i fixa la posició.',
        'Torna al centre i repeteix.',
      ],
      en: [
        'Take two or three quick lateral steps.',
        'Brake with the outside foot and stick the position.',
        'Return to centre and repeat.',
      ],
    },
    cues: {
      es: ['Rodilla alineada.', 'Aterriza en silencio.'],
      ca: ['Genoll alineat.', 'Aterra en silenci.'],
      en: ['Knee aligned.', 'Land quietly.'],
    },
    mistakes: {
      es: ['Cruzar los pies.', 'Frenar con la rodilla rígida.'],
      ca: ['Creuar els peus.', 'Frenar amb el genoll rígid.'],
      en: ['Crossing the feet.', 'Braking with a stiff knee.'],
    },
    stopSignals: {
      es: 'Dolor en la rodilla o en el tobillo.',
      ca: 'Dolor al genoll o al turmell.',
      en: 'Knee or ankle pain.',
    },
    regions: ['knee', 'ankle-foot'],
    methods: ['dynamic'],
    goals: ['knee-control', 'end-range-strength'],
    sports: ['basketball', 'football', 'futsal', 'volleyball'],
    timing: ['pre-workout', 'dedicated'],
    equipment: ['none'],
    media: [
      {
        type: 'image',
        url: '/media/exercises/balance.svg',
        alt: {
          es: 'Equilibrio: mantén el apoyo a una pierna con control.',
          ca: 'Equilibri: mantén el suport a una cama amb control.',
          en: 'Balance: stay on one leg with control.',
        },
      },
    ],
    movements: ['jump', 'landing'],
    capacities: ['change-of-direction', 'landing-control', 'knee-alignment'],
    actions: ['change-of-direction', 'landing'],
    phases: ['potentiate', 'main'],
    complexity: 3,
    impact: 'low',
    unilateral: false,
    prescription: reps(3, 5, false, 45, [4, 6]),
    alternatives: ['lateral-bound-stick', 'deceleration-step-down'],
    evidenceLevel: 'limited',
    sourceId: 'S11',
  }),

  defineExercise({
    id: 'levator-scapulae-stretch',
    name: {
      es: 'Estiramiento del elevador de la escápula',
      ca: 'Estirament de l’elevador de l’escàpula',
      en: 'Levator scapulae stretch',
    },
    summary: {
      es: 'Estiramiento suave de cuello y escápula.',
      ca: 'Estirament suau de coll i escàpula.',
      en: 'Gentle neck and scapula stretch.',
    },
    instructions: {
      es: [
        'Siéntate con la mano en la nuca o en el hombro contrario.',
        'Mira hacia la axila contraria y baja la cabeza.',
        'Sostén sin dolor y respira.',
      ],
      ca: [
        'Seu amb la mà al clatell o a l’espatlla contrària.',
        'Mira cap a l’aixella contrària i baixa el cap.',
        'Aguanta sense dolor i respira.',
      ],
      en: [
        'Sit with the hand behind the head or on the opposite shoulder.',
        'Look toward the opposite armpit and lower the head.',
        'Hold without pain and breathe.',
      ],
    },
    cues: {
      es: ['Hombro relajado.', 'Estiramiento suave.'],
      ca: ['Espatlla relaxada.', 'Estirament suau.'],
      en: ['Shoulder relaxed.', 'Gentle stretch.'],
    },
    mistakes: {
      es: ['Tirar fuerte del cuello.', 'Elevar el hombro.'],
      ca: ['Estirar fort del coll.', 'Elevar l’espatlla.'],
      en: ['Pulling hard on the neck.', 'Lifting the shoulder.'],
    },
    stopSignals: {
      es: 'Hormigueo, mareo o dolor cervical.',
      ca: 'Formigueig, mareig o dolor cervical.',
      en: 'Tingling, dizziness or neck pain.',
    },
    regions: ['neck'],
    methods: ['static'],
    goals: ['neck-control'],
    sports: ['general', 'road-cycling'],
    timing: ['dedicated', 'night'],
    equipment: ['none'],
    media: [
      {
        type: 'image',
        url: '/media/exercises/neck.svg',
        alt: {
          es: 'Cuello: gira la cabeza suavemente sin forzar.',
          ca: 'Coll: gira el cap suaument sense forçar.',
          en: 'Neck: turn the head gently without forcing.',
        },
      },
    ],
    capacities: ['neck-control'],
    actions: [],
    phases: ['cooldown', 'recovery'],
    complexity: 1,
    impact: 'none',
    unilateral: true,
    prescription: hold(2, 30, true, 15, [2, 4]),
    alternatives: ['upper-trap-stretch', 'neck-controlled-rotation'],
    evidenceLevel: 'limited',
    sourceId: 'S16',
  }),

  defineExercise({
    id: 'heel-walk',
    name: {
      es: 'Caminata de talones',
      ca: 'Caminada de talons',
      en: 'Heel walk',
    },
    summary: {
      es: 'Trabajo del tibial anterior caminando sobre los talones.',
      ca: 'Treball del tibial anterior caminant sobre els talons.',
      en: 'Tibialis anterior work walking on the heels.',
    },
    instructions: {
      es: [
        'Camina apoyando solo los talones.',
        'Mantén las puntas de los pies elevadas.',
        'Da pasos cortos y controlados.',
      ],
      ca: [
        'Camina recolzant només els talons.',
        'Mantén les puntes dels peus elevades.',
        'Fes passos curts i controlats.',
      ],
      en: [
        'Walk supporting only the heels.',
        'Keep the toes lifted.',
        'Take short, controlled steps.',
      ],
    },
    cues: {
      es: ['Tronco erguido.', 'Pasos pequeños.'],
      ca: ['Tronc dret.', 'Passos petits.'],
      en: ['Trunk tall.', 'Small steps.'],
    },
    mistakes: {
      es: ['Apoyar toda la planta.', 'Inclinarse hacia atrás.'],
      ca: ['Recolzar tota la planta.', 'Inclinar-se enrere.'],
      en: ['Putting the whole foot down.', 'Leaning backward.'],
    },
    stopSignals: {
      es: 'Dolor en la espinilla o en el tobillo.',
      ca: 'Dolor a la tíbia o al turmell.',
      en: 'Shin or ankle pain.',
    },
    regions: ['ankle-foot'],
    methods: ['loaded-rom'],
    goals: ['ankle-dorsiflexion', 'end-range-strength'],
    sports: ['running', 'hiking', 'basketball'],
    timing: ['pre-workout', 'dedicated'],
    equipment: ['none'],
    media: [
      {
        type: 'image',
        url: '/media/exercises/ankle-dorsiflexion.svg',
        alt: {
          es: 'Dorsiflexión de tobillo: lleva la rodilla hacia delante sin levantar el talón.',
          ca: 'Dorsiflexió de turmell: porta el genoll endavant sense aixecar el taló.',
          en: 'Ankle dorsiflexion: drive the knee forward without lifting the heel.',
        },
      },
    ],
    movements: ['gait'],
    capacities: ['foot-intrinsic', 'foot-ankle-dorsiflexion'],
    actions: ['gait'],
    phases: ['activate', 'main'],
    complexity: 1,
    impact: 'none',
    unilateral: false,
    prescription: reps(3, 20, false, 30, [2, 4]),
    alternatives: ['tibialis-raises', 'toe-yoga'],
    evidenceLevel: 'expert-practice',
  }),
]
