import type { AssessmentProtocol } from '../../domain/assessment/types'

/**
 * Protocolos de evaluación de la guía. No son pruebas diagnósticas: sirven para
 * observar tendencias comparando siempre las mismas condiciones.
 */
const baseAssessments: AssessmentProtocol[] = [
  {
    id: 'knee-to-wall',
    slug: 'knee-to-wall',
    version: 1,
    name: {
      es: 'Rodilla a la pared',
      ca: 'Genoll a la paret',
      en: 'Knee-to-wall',
    },
    summary: {
      es: 'Distancia máxima del dedo del pie a la pared manteniendo el talón apoyado.',
      ca: 'Distància màxima del dit del peu a la paret mantenint el taló recolzat.',
      en: 'Maximum toe-to-wall distance keeping the heel down.',
    },
    unit: 'cm',
    sides: 'both',
    instructions: {
      es: [
        'Coloca el pie con el talón apoyado y el segundo dedo alineado.',
        'Lleva la rodilla a tocar la pared sin levantar el talón.',
        'Registra la distancia máxima del dedo a la pared.',
      ],
      ca: [
        'Col·loca el peu amb el taló recolzat i el segon dit alineat.',
        'Porta el genoll a tocar la paret sense aixecar el taló.',
        'Registra la distància màxima del dit a la paret.',
      ],
      en: [
        'Place the foot with the heel down and the second toe aligned.',
        'Drive the knee to touch the wall without lifting the heel.',
        'Record the maximum toe-to-wall distance.',
      ],
    },
    evidence: [{ level: 'moderate' }],
  },
  {
    id: 'deep-squat-video',
    slug: 'deep-squat-video',
    version: 1,
    name: {
      es: 'Deep squat en vídeo',
      ca: 'Deep squat en vídeo',
      en: 'Deep squat on video',
    },
    summary: {
      es: 'Observación cualitativa de la sentadilla profunda. Sin puntuación diagnóstica.',
      ca: "Observació qualitativa de l'esquat profund. Sense puntuació diagnòstica.",
      en: 'Qualitative observation of the deep squat. No diagnostic score.',
    },
    unit: 'score',
    sides: 'none',
    instructions: {
      es: [
        'Graba una sentadilla profunda relajada desde el frente y de lado.',
        'Guarda el vídeo localmente para comparar tendencias.',
        'No interpretes el resultado como déficit articular concreto.',
      ],
      ca: [
        'Enregistra un esquat profund relaxat des del davant i de costat.',
        'Desa el vídeo localment per comparar tendències.',
        'No interpretis el resultat com un dèficit articular concret.',
      ],
      en: [
        'Record a relaxed deep squat from the front and the side.',
        'Save the video locally to compare trends.',
        'Do not read the result as a specific joint deficit.',
      ],
    },
    evidence: [{ level: 'low' }],
  },
  {
    id: 'hip-90-90-active-rotation',
    slug: 'hip-90-90-active-rotation',
    version: 1,
    name: {
      es: 'Rotación activa de cadera 90/90',
      ca: 'Rotació activa de maluc 90/90',
      en: 'Active 90/90 hip rotation',
    },
    summary: {
      es: 'Rango activo de rotación de cadera sentado en 90/90.',
      ca: 'Rang actiu de rotació de maluc assegut en 90/90.',
      en: 'Active hip rotation range seated in 90/90.',
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Siéntate en posición 90/90 sin apoyo de manos.',
        'Mide el ángulo que puedes mantener activamente.',
        'Compara siempre el mismo lado y el mismo protocolo.',
      ],
      ca: [
        'Seu en posició 90/90 sense suport de mans.',
        "Mesura l'angle que pots mantenir activament.",
        'Compara sempre el mateix costat i el mateix protocol.',
      ],
      en: [
        'Sit in the 90/90 position without hand support.',
        'Measure the angle you can actively hold.',
        'Always compare the same side and the same protocol.',
      ],
    },
    evidence: [{ level: 'low' }],
  },
  {
    id: 'straight-leg-raise',
    slug: 'straight-leg-raise',
    version: 1,
    name: {
      es: 'Elevación activa de pierna recta',
      ca: 'Elevació activa de cama recta',
      en: 'Active straight leg raise',
    },
    summary: {
      es: 'Rango activo de flexión de cadera con rodilla extendida.',
      ca: 'Rang actiu de flexió de maluc amb el genoll estès.',
      en: 'Active hip flexion range with the knee straight.',
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Tumbado boca arriba, eleva la pierna recta sin arquear la lumbar.',
        'Registra el ángulo máximo controlado.',
      ],
      ca: [
        'Estirat de panxa enlaire, aixeca la cama recta sense arquejar la lumbar.',
        "Registra l'angle màxim controlat.",
      ],
      en: [
        'Lying on your back, lift the straight leg without arching the low back.',
        'Record the maximum controlled angle.',
      ],
    },
    evidence: [{ level: 'low' }],
  },
  {
    id: 'shoulder-flexion-wall',
    slug: 'shoulder-flexion-wall',
    version: 1,
    name: {
      es: 'Flexión de hombro contra pared',
      ca: "Flexió d'espatlla contra la paret",
      en: 'Shoulder flexion against wall',
    },
    summary: {
      es: 'Flexión de hombro sin extensión lumbar compensatoria.',
      ca: "Flexió d'espatlla sense extensió lumbar compensatòria.",
      en: 'Shoulder flexion without compensatory low-back extension.',
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'De espaldas a la pared, sube los brazos sin despegar la lumbar.',
        'Registra el ángulo máximo sin compensar.',
      ],
      ca: [
        "D'esquenes a la paret, puja els braços sense desenganxar la lumbar.",
        "Registra l'angle màxim sense compensar.",
      ],
      en: [
        'With your back to the wall, raise the arms without lifting the low back.',
        'Record the maximum angle without compensating.',
      ],
    },
    evidence: [{ level: 'low' }],
  },
  {
    id: 'shoulder-external-rotation',
    slug: 'shoulder-external-rotation',
    version: 1,
    name: {
      es: 'Rotación externa de hombro',
      ca: "Rotació externa d'espatlla",
      en: 'Shoulder external rotation',
    },
    summary: {
      es: 'Rotación externa de hombro si se puede estandarizar.',
      ca: "Rotació externa d'espatlla si es pot estandarditzar.",
      en: 'Shoulder external rotation if it can be standardised.',
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Con el codo a 90° pegado al cuerpo, rota hacia fuera.',
        'Estandariza posición, instrumento y calentamiento.',
      ],
      ca: [
        'Amb el colze a 90° enganxat al cos, rota cap enfora.',
        'Estandarditza posició, instrument i escalfament.',
      ],
      en: [
        'With the elbow at 90° tucked to the body, rotate outward.',
        'Standardise position, tool and warm-up.',
      ],
    },
    evidence: [{ level: 'low' }],
  },
  {
    id: 'thoracic-rotation',
    slug: 'thoracic-rotation',
    version: 1,
    name: {
      es: 'Rotación torácica',
      ca: 'Rotació toràcica',
      en: 'Thoracic rotation',
    },
    summary: {
      es: 'Rotación torácica sentado con la pelvis estabilizada.',
      ca: 'Rotació toràcica assegut amb la pelvis estabilitzada.',
      en: 'Seated thoracic rotation with the pelvis stable.',
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Sentado con las rodillas juntas, cruza los brazos sobre el pecho.',
        'Rota el tronco al máximo controlado y registra el ángulo.',
      ],
      ca: [
        'Assegut amb els genolls junts, creua els braços sobre el pit.',
        "Rota el tronc al màxim controlat i registra l'angle.",
      ],
      en: [
        'Seated with the knees together, cross the arms over the chest.',
        'Rotate the torso to the maximum controlled range and record the angle.',
      ],
    },
    evidence: [{ level: 'low' }],
  },
  {
    id: 'wrist-extension-support',
    slug: 'wrist-extension-support',
    version: 1,
    name: {
      es: 'Extensión de muñeca en apoyo',
      ca: 'Extensió de canell en suport',
      en: 'Wrist extension in support',
    },
    summary: {
      es: 'Tolerancia de extensión de muñeca en apoyo.',
      ca: "Tolerància d'extensió de canell en suport.",
      en: 'Wrist extension tolerance in support.',
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'En cuadrupedia, mide la extensión de muñeca tolerable sin dolor.',
        'Registra solo si no hay dolor.',
      ],
      ca: [
        "En quadrupèdia, mesura l'extensió de canell tolerable sense dolor.",
        'Registra només si no hi ha dolor.',
      ],
      en: [
        'In quadruped, measure the tolerable wrist extension without pain.',
        'Record only if there is no pain.',
      ],
    },
    evidence: [{ level: 'expert-practice' }],
  },
  {
    id: 'control-composite',
    slug: 'control-composite',
    version: 1,
    name: {
      es: 'Control en Cossack, hip airplane, wall slide y overhead squat',
      ca: 'Control en Cossack, hip airplane, wall slide i overhead squat',
      en: 'Control in Cossack, hip airplane, wall slide and overhead squat',
    },
    summary: {
      es: 'Observación conjunta de control en cuatro tareas representativas.',
      ca: 'Observació conjunta de control en quatre tasques representatives.',
      en: 'Combined observation of control across four representative tasks.',
    },
    unit: 'score',
    sides: 'none',
    instructions: {
      es: [
        'Ejecuta cada tarea con la misma carga y orden.',
        'Puntúa el control percibido de forma consistente.',
        'No lo interpretes como prueba de déficit articular.',
      ],
      ca: [
        'Executa cada tasca amb la mateixa càrrega i ordre.',
        'Puntua el control percebut de manera consistent.',
        'No ho interpretis com una prova de dèficit articular.',
      ],
      en: [
        'Perform each task with the same load and order.',
        'Score perceived control consistently.',
        'Do not read it as a test of a joint deficit.',
      ],
    },
    evidence: [{ level: 'expert-practice' }],
  },
  {
    id: 'single-leg-balance',
    slug: 'single-leg-balance',
    version: 1,
    name: {
      es: 'Equilibrio a una pierna',
      ca: 'Equilibri a una cama',
      en: 'Single-leg balance',
    },
    summary: {
      es: 'Segundos de equilibrio estable sobre una pierna con los ojos abiertos.',
      ca: 'Segons d’equilibri estable sobre una cama amb els ulls oberts.',
      en: 'Seconds of stable single-leg balance with eyes open.',
    },
    unit: 'seconds',
    sides: 'both',
    instructions: {
      es: [
        'Apoya una pierna con la rodilla ligeramente doblada.',
        'Cuenta los segundos hasta perder el equilibrio o mover el pie.',
        'Compara siempre en el mismo suelo y calzado.',
      ],
      ca: [
        'Recolza una cama amb el genoll lleugerament doblegat.',
        'Compta els segons fins a perdre l’equilibri o moure el peu.',
        'Compara sempre al mateix terra i calçat.',
      ],
      en: [
        'Stand on one leg with the knee slightly bent.',
        'Count the seconds until you lose balance or the foot moves.',
        'Compare always on the same floor and footwear.',
      ],
    },
    evidence: [{ level: 'moderate' }],
  },
  {
    id: 'adductor-squeeze',
    slug: 'adductor-squeeze',
    version: 1,
    name: {
      es: 'Squeeze de aductores',
      ca: 'Squeeze d’adductors',
      en: 'Adductor squeeze',
    },
    summary: {
      es: 'Fuerza de aducción percibida contra un objeto, sin valor diagnóstico.',
      ca: 'Força d’adducció percebuda contra un objecte, sense valor diagnòstic.',
      en: 'Perceived adduction strength against an object, not diagnostic.',
    },
    unit: 'score',
    sides: 'none',
    instructions: {
      es: [
        'Con las rodillas dobladas, aprieta un objeto entre ellas.',
        'Puntúa la fuerza e intensidad percibida de forma consistente.',
        'No lo interpretes como un diagnóstico de la ingle.',
      ],
      ca: [
        'Amb els genolls doblegats, apreta un objecte entre ells.',
        'Puntua la força i intensitat percebudes de manera consistent.',
        'No ho interpretis com un diagnòstic de l’engonal.',
      ],
      en: [
        'With the knees bent, squeeze an object between them.',
        'Score perceived strength and intensity consistently.',
        'Do not read it as a groin diagnosis.',
      ],
    },
    evidence: [{ level: 'moderate' }],
  },
]

/** Clasificación por región/capacidad/deporte (para agrupar y sugerir). */
const classification: Partial<
  Record<string, Pick<AssessmentProtocol, 'regions' | 'capacities' | 'sports'>>
> = {
  'knee-to-wall': {
    regions: ['ankle-foot'],
    capacities: ['foot-ankle-dorsiflexion'],
    sports: ['running', 'hiking', 'basketball', 'football', 'weightlifting'],
  },
  'deep-squat-video': {
    regions: ['ankle-foot', 'hip-adductors', 'knee', 'thoracic-spine'],
    capacities: ['end-range-strength'],
    sports: ['weightlifting', 'crossfit', 'basketball'],
  },
  'hip-90-90-active-rotation': {
    regions: ['hip-adductors'],
    capacities: ['hip-rotation'],
    sports: ['football', 'hockey', 'mma', 'bjj', 'kickboxing'],
  },
  'straight-leg-raise': {
    regions: ['hip-adductors'],
    capacities: ['hamstring-length'],
    sports: ['running', 'football', 'hiking'],
  },
  'shoulder-flexion-wall': {
    regions: ['shoulder-scapula', 'thoracic-spine'],
    capacities: ['shoulder-flexion', 'thoracic-extension'],
    sports: [
      'swimming',
      'volleyball',
      'weightlifting',
      'crossfit',
      'gymnastics',
    ],
  },
  'shoulder-external-rotation': {
    regions: ['shoulder-scapula'],
    capacities: ['shoulder-rotation', 'rotator-cuff'],
    sports: ['swimming', 'tennis', 'padel', 'handball', 'volleyball'],
  },
  'thoracic-rotation': {
    regions: ['thoracic-spine'],
    capacities: ['thoracic-rotation'],
    sports: ['golf', 'tennis', 'swimming', 'rowing', 'hockey'],
  },
  'wrist-extension-support': {
    regions: ['wrist-elbow'],
    capacities: ['wrist-hand'],
    sports: ['gymnastics', 'climbing', 'crossfit', 'calisthenics'],
  },
  'control-composite': {
    regions: ['ankle-foot', 'hip-adductors', 'knee', 'shoulder-scapula'],
    capacities: ['end-range-strength', 'knee-alignment', 'scapular-control'],
    sports: ['crossfit', 'weightlifting', 'basketball'],
  },
  'single-leg-balance': {
    regions: ['ankle-foot', 'knee'],
    capacities: ['unilateral-balance', 'proprioception'],
    sports: ['running', 'basketball', 'volleyball', 'skiing', 'hiking'],
  },
  'adductor-squeeze': {
    regions: ['hip-adductors'],
    capacities: ['adductor-length'],
    sports: ['football', 'hockey', 'mma', 'rugby'],
  },
}

export const assessments: AssessmentProtocol[] = baseAssessments.map(
  (assessment) => ({
    ...assessment,
    ...(classification[assessment.id] ?? {}),
  }),
)
