import { defineExercise, hold, reps } from './defineExercise'

/** Pie, tobillo, sóleo y equilibrio unilateral (Fase 5). */
export const multisportAnkleExercises = [
  defineExercise({
    id: 'ankle-knee-to-wall',
    name: {
      es: 'Rodilla a la pared en carga',
      ca: 'Genoll a la paret en càrrega',
      en: 'Loaded knee-to-wall',
    },
    summary: {
      es: 'Test y movilidad de dorsiflexión en carga con talón apoyado.',
      ca: 'Test i mobilitat de dorsiflexió en càrrega amb taló recolzat.',
      en: 'Loaded dorsiflexion test and mobility with the heel down.',
    },
    instructions: {
      es: [
        'Coloca el pie a un palmo de la pared con el talón apoyado.',
        'Lleva la rodilla hacia la pared manteniendo el talón en el suelo.',
        'Toca la pared y vuelve despacio sin perder el apoyo.',
      ],
      ca: [
        'Col·loca el peu a un pam de la paret amb el taló recolzat.',
        'Porta el genoll cap a la paret mantenint el taló a terra.',
        'Toca la paret i torna a poc a poc sense perdre el suport.',
      ],
      en: [
        'Place the foot a hand-width from the wall with the heel down.',
        'Drive the knee toward the wall keeping the heel on the floor.',
        'Touch the wall and return slowly without losing the support.',
      ],
    },
    cues: {
      es: ['Talón pegado al suelo.', 'Rodilla alineada con el segundo dedo.'],
      ca: ['Taló enganxat a terra.', 'Genoll alineat amb el segon dit.'],
      en: ['Heel glued to the floor.', 'Knee in line with the second toe.'],
    },
    mistakes: {
      es: ['Levantar el talón.', 'Girar el pie hacia fuera.'],
      ca: ['Aixecar el taló.', 'Girar el peu cap enfora.'],
      en: ['Lifting the heel.', 'Turning the foot out.'],
    },
    stopSignals: {
      es: 'Dolor punzante en la parte delantera del tobillo.',
    },
    regions: ['ankle-foot'],
    methods: ['dynamic'],
    goals: ['ankle-dorsiflexion'],
    sports: [
      'running',
      'crossfit',
      'basketball',
      'football',
      'hiking',
      'weightlifting',
    ],
    timing: ['morning', 'pre-workout', 'pre-crossfit'],
    equipment: ['wall'],
    movements: ['squat', 'gait'],
    capacities: ['foot-ankle-dorsiflexion', 'gastrocnemius-soleus'],
    actions: ['squat'],
    phases: ['mobilise'],
    prescription: reps(2, 10),
    evidenceLevel: 'moderate',
  }),

  defineExercise({
    id: 'bent-knee-soleus-mobilization',
    name: {
      es: 'Movilización de sóleo con rodilla flexionada',
      ca: 'Mobilització de soli amb genoll flexionat',
      en: 'Bent-knee soleus mobilization',
    },
    summary: {
      es: 'Movilidad dinámica del sóleo en carga con la rodilla doblada.',
      ca: 'Mobilitat dinàmica del soli en càrrega amb el genoll doblegat.',
      en: 'Dynamic loaded soleus mobility with the knee bent.',
    },
    instructions: {
      es: [
        'Apoya el pie en el suelo con la rodilla flexionada.',
        'Lleva la rodilla hacia delante por encima del pie.',
        'Vuelve despacio manteniendo el talón apoyado.',
      ],
      ca: [
        'Recolza el peu a terra amb el genoll flexionat.',
        'Porta el genoll endavant per sobre del peu.',
        'Torna a poc a poc mantenint el taló recolzat.',
      ],
      en: [
        'Set the foot on the floor with the knee bent.',
        'Drive the knee forward over the foot.',
        'Return slowly keeping the heel down.',
      ],
    },
    cues: {
      es: 'Rodilla doblada durante todo el recorrido.',
      ca: 'Genoll doblegat durant tot el recorregut.',
      en: 'Knee stays bent throughout.',
    },
    mistakes: {
      es: ['Estirar la rodilla.', 'Levantar el talón.'],
      ca: ['Estirar el genoll.', 'Aixecar el taló.'],
      en: ['Straightening the knee.', 'Lifting the heel.'],
    },
    stopSignals: {
      es: 'Dolor agudo en el tendón de Aquiles o en el sóleo.',
    },
    regions: ['ankle-foot'],
    methods: ['dynamic'],
    goals: ['ankle-dorsiflexion'],
    sports: ['running', 'hiking', 'trail-running', 'basketball', 'football'],
    timing: ['morning', 'pre-workout'],
    equipment: ['none'],
    movements: ['gait', 'squat'],
    capacities: ['gastrocnemius-soleus', 'foot-ankle-dorsiflexion'],
    actions: ['squat'],
    phases: ['mobilise'],
    prescription: reps(2, 10),
    evidenceLevel: 'moderate',
  }),

  defineExercise({
    id: 'straight-knee-calf-mobilization',
    name: {
      es: 'Movilización de gemelo con rodilla extendida',
      ca: 'Mobilització de bessó amb genoll estès',
      en: 'Straight-knee calf mobilization',
    },
    summary: {
      es: 'Movilidad dinámica del gemelo con la rodilla extendida.',
      ca: 'Mobilitat dinàmica del bessó amb el genoll estès.',
      en: 'Dynamic calf mobility with the knee straight.',
    },
    instructions: {
      es: [
        'Apoya las manos en la pared y da un paso atrás.',
        'Mantén la rodilla de atrás extendida y el talón en el suelo.',
        'Acerca la cadera a la pared y vuelve despacio.',
      ],
      ca: [
        'Recolza les mans a la paret i fes un pas enrere.',
        'Mantén el genoll del darrere estès i el taló a terra.',
        'Acosta el maluc a la paret i torna a poc a poc.',
      ],
      en: [
        'Place your hands on the wall and step back.',
        'Keep the back knee straight and the heel on the floor.',
        'Bring the hips toward the wall and return slowly.',
      ],
    },
    cues: {
      es: 'Rodilla recta y cadera hacia delante.',
      ca: 'Genoll recte i maluc endavant.',
      en: 'Knee straight and hips forward.',
    },
    mistakes: {
      es: ['Doblar la rodilla de atrás.', 'Levantar el talón.'],
      ca: ['Doblegar el genoll del darrere.', 'Aixecar el taló.'],
      en: ['Bending the back knee.', 'Lifting the heel.'],
    },
    stopSignals: {
      es: 'Dolor agudo en el tendón de Aquiles.',
    },
    regions: ['ankle-foot'],
    methods: ['dynamic'],
    goals: ['ankle-dorsiflexion'],
    sports: ['running', 'hiking', 'football', 'basketball'],
    timing: ['morning', 'pre-workout'],
    equipment: ['wall'],
    movements: ['gait'],
    capacities: ['gastrocnemius-soleus'],
    actions: ['gait'],
    phases: ['mobilise'],
    prescription: reps(2, 10),
    evidenceLevel: 'moderate',
  }),

  defineExercise({
    id: 'tibialis-raises',
    name: {
      es: 'Elevaciones de tibial anterior',
      ca: 'Elevacions de tibial anterior',
      en: 'Tibialis raises',
    },
    summary: {
      es: 'Fuerza del tibial anterior para la fase de frenado y control del pie.',
      ca: 'Força del tibial anterior per a la fase de frenada i control del peu.',
      en: 'Tibialis anterior strength for braking and foot control.',
    },
    instructions: {
      es: [
        'Apoya la espalda en la pared y adelanta los pies.',
        'Levanta la punta de los pies hacia arriba.',
        'Baja despacio sin dejarlos caer.',
      ],
      ca: [
        "Recolza l'esquena a la paret i avança els peus.",
        'Aixeca la punta dels peus cap amunt.',
        'Baixa a poc a poc sense deixar-los caure.',
      ],
      en: [
        'Lean your back against the wall and step the feet forward.',
        'Lift the toes up toward you.',
        'Lower slowly without dropping them.',
      ],
    },
    cues: {
      es: 'Movimiento controlado, sin rebote.',
      ca: 'Moviment controlat, sense rebot.',
      en: 'Controlled movement, no bouncing.',
    },
    mistakes: {
      es: ['Buscar repeticiones rápidas.', 'Empujar con la cadera.'],
      ca: ['Buscar repeticions ràpides.', 'Empènyer amb el maluc.'],
      en: ['Rushing reps.', 'Pushing from the hip.'],
    },
    stopSignals: {
      es: 'Dolor en la parte delantera de la espinilla.',
    },
    regions: ['ankle-foot'],
    methods: ['loaded-rom', 'eccentric'],
    goals: ['ankle-dorsiflexion', 'end-range-strength'],
    sports: [
      'running',
      'trail-running',
      'hiking',
      'basketball',
      'football',
      'skiing',
    ],
    timing: ['dedicated', 'post-workout'],
    equipment: ['wall'],
    movements: ['gait'],
    capacities: [
      'foot-intrinsic',
      'foot-ankle-dorsiflexion',
      'eccentric-control',
    ],
    actions: ['gait'],
    phases: ['main', 'potentiate'],
    complexity: 1,
    prescription: reps(3, 12, true, 30, [4, 6]),
    evidenceLevel: 'moderate',
  }),

  defineExercise({
    id: 'short-foot-hold',
    name: {
      es: 'Sostén de pie corto',
      ca: 'Sosteniment de peu curt',
      en: 'Short-foot hold',
    },
    summary: {
      es: 'Control intrínseco del pie sin usar los dedos para agarrar.',
      ca: 'Control intrínsec del peu sense usar els dits per agafar.',
      en: 'Foot intrinsic control without curling the toes.',
    },
    instructions: {
      es: [
        'Apoya el pie sin agarrar con los dedos.',
        'Acorta el pie como si acercaras la punta al talón.',
        'Mantén la posición sin curvar los dedos.',
      ],
      ca: [
        'Recolza el peu sense agafar amb els dits.',
        'Escurça el peu com si apropessis la punta al taló.',
        'Mantén la posició sense corbar els dits.',
      ],
      en: [
        'Set the foot down without gripping with the toes.',
        'Shorten the foot as if drawing the ball toward the heel.',
        'Hold without curling the toes.',
      ],
    },
    cues: {
      es: 'Dedos largos y relajados.',
      ca: 'Dits llargs i relaxats.',
      en: 'Toes long and relaxed.',
    },
    mistakes: {
      es: ['Curvar los dedos.', 'Girar el pie hacia dentro.'],
      ca: ['Corbar els dits.', 'Girar el peu cap endins.'],
      en: ['Curling the toes.', 'Rolling the foot inward.'],
    },
    stopSignals: {
      es: 'Calambre que no desaparece al parar.',
    },
    regions: ['ankle-foot'],
    methods: ['isometric'],
    goals: ['end-range-strength'],
    sports: ['running', 'hiking', 'basketball', 'gymnastics'],
    timing: ['dedicated'],
    equipment: ['none'],
    movements: ['gait'],
    capacities: ['foot-intrinsic', 'unilateral-balance'],
    actions: ['balance'],
    phases: ['main'],
    unilateral: true,
    complexity: 2,
    prescription: hold(3, 20, true, 20, [3, 5]),
    evidenceLevel: 'limited',
  }),

  defineExercise({
    id: 'toe-yoga',
    name: {
      es: 'Toe yoga',
      ca: 'Toe yoga',
      en: 'Toe yoga',
    },
    summary: {
      es: 'Control independiente del dedo gordo y del resto de los dedos.',
      ca: 'Control independent del dit gros i de la resta de dits.',
      en: 'Independent control of the big toe and the remaining toes.',
    },
    instructions: {
      es: [
        'Apoya el pie en el suelo.',
        'Levanta solo el dedo gordo dejando el resto apoyado.',
        'Cambia: levanta los demás dedos y mantén el gordo abajo.',
      ],
      ca: [
        'Recolza el peu a terra.',
        'Aixeca només el dit gros deixant la resta recolzats.',
        'Canvia: aixeca els altres dits i mantén el gros a baix.',
      ],
      en: [
        'Set the foot on the floor.',
        'Lift only the big toe, leaving the rest down.',
        'Switch: lift the other toes and keep the big toe down.',
      ],
    },
    cues: {
      es: 'Movimiento pequeño y limpio.',
      ca: 'Moviment petit i net.',
      en: 'Small, clean movement.',
    },
    mistakes: {
      es: ['Mover todo el pie.', 'Tensar la pierna.'],
      ca: ['Moure tot el peu.', 'Tensar la cama.'],
      en: ['Moving the whole foot.', 'Tensing the leg.'],
    },
    stopSignals: {
      es: 'Dolor en la planta o en los dedos.',
    },
    regions: ['ankle-foot'],
    methods: ['car'],
    goals: ['end-range-strength', 'general-mobility'],
    sports: ['running', 'hiking', 'climbing', 'general'],
    timing: ['morning', 'dedicated'],
    equipment: ['none'],
    movements: ['gait'],
    capacities: ['foot-intrinsic'],
    actions: ['balance'],
    phases: ['activate'],
    unilateral: true,
    complexity: 2,
    prescription: reps(2, 8, true, 10, [1, 3]),
    evidenceLevel: 'limited',
  }),

  defineExercise({
    id: 'single-leg-balance-reach',
    name: {
      es: 'Equilibrio a una pierna con alcance',
      ca: 'Equilibri a una cama amb abast',
      en: 'Single-leg balance reach',
    },
    summary: {
      es: 'Equilibrio y propiocepción alcanzando en varias direcciones.',
      ca: 'Equilibri i propiocepció abastant en diverses direccions.',
      en: 'Balance and proprioception reaching in several directions.',
    },
    instructions: {
      es: [
        'Mantente de pie sobre una pierna.',
        'Alcanza con la otra pierna hacia delante, al lado y atrás.',
        'Vuelve al centro sin apoyar el pie libre.',
      ],
      ca: [
        'Mantén-te dret sobre una cama.',
        "Abasta amb l'altra cama endavant, al costat i enrere.",
        'Torna al centre sense recolzar el peu lliure.',
      ],
      en: [
        'Stand on one leg.',
        'Reach with the other leg forward, to the side and back.',
        'Return to the centre without touching the free foot down.',
      ],
    },
    cues: {
      es: 'Rodilla estable y mirada al frente.',
      ca: 'Genoll estable i mirada al front.',
      en: 'Stable knee and gaze forward.',
    },
    mistakes: {
      es: ['Apoyar el pie libre.', 'Girar la rodilla hacia dentro.'],
      ca: ['Recolzar el peu lliure.', 'Girar el genoll cap endins.'],
      en: ['Touching the free foot down.', 'Collapsing the knee inward.'],
    },
    stopSignals: {
      es: 'Inestabilidad que impide mantener el apoyo.',
    },
    regions: ['ankle-foot', 'knee'],
    methods: ['dynamic'],
    goals: ['knee-control', 'end-range-strength'],
    sports: ['basketball', 'football', 'hiking', 'skiing', 'volleyball'],
    timing: ['morning', 'pre-workout', 'dedicated'],
    equipment: ['none'],
    movements: ['landing'],
    capacities: ['unilateral-balance', 'proprioception', 'knee-alignment'],
    actions: ['balance', 'landing'],
    phases: ['activate', 'mobilise'],
    unilateral: true,
    complexity: 2,
    prescription: reps(2, 6, true, 20),
    evidenceLevel: 'moderate',
  }),

  defineExercise({
    id: 'controlled-calf-raise',
    name: {
      es: 'Elevación de talones controlada',
      ca: 'Elevació de talons controlada',
      en: 'Controlled calf raise',
    },
    summary: {
      es: 'Fuerza de gemelo y sóleo con bajada lenta y rango completo.',
      ca: 'Força de bessó i soli amb baixada lenta i rang complet.',
      en: 'Calf and soleus strength with a slow, full-range lowering.',
    },
    instructions: {
      es: [
        'De pie, sube sobre las puntas de los pies.',
        'Aguanta arriba un instante.',
        'Baja el talón muy despacio hasta el suelo.',
      ],
      ca: [
        'Dempeus, puja sobre les puntes dels peus.',
        'Aguanta a dalt un instant.',
        'Baixa el taló molt a poc a poc fins a terra.',
      ],
      en: [
        'Standing, rise onto the balls of your feet.',
        'Pause briefly at the top.',
        'Lower the heel very slowly to the floor.',
      ],
    },
    cues: {
      es: 'Subir rápido, bajar lento.',
      ca: 'Pujar ràpid, baixar lent.',
      en: 'Rise fast, lower slow.',
    },
    mistakes: {
      es: ['Rebotar abajo.', 'Hacer solo la mitad del recorrido.'],
      ca: ['Rebotar a baix.', 'Fer només la meitat del recorregut.'],
      en: ['Bouncing at the bottom.', 'Using only half the range.'],
    },
    stopSignals: {
      es: 'Dolor en el tendón de Aquiles.',
    },
    regions: ['ankle-foot'],
    methods: ['eccentric', 'loaded-rom'],
    goals: ['end-range-strength'],
    sports: ['running', 'hiking', 'basketball', 'football', 'volleyball'],
    timing: ['dedicated'],
    equipment: ['none'],
    movements: ['gait'],
    capacities: [
      'gastrocnemius-soleus',
      'eccentric-control',
      'end-range-strength',
    ],
    actions: ['gait'],
    phases: ['main', 'potentiate'],
    unilateral: false,
    complexity: 1,
    prescription: reps(3, 12, false, 45, [4, 7]),
    evidenceLevel: 'moderate',
  }),
]
