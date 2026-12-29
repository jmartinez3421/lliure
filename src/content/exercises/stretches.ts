import { defineExercise, hold, type ExerciseSeed } from './defineExercise'

type Words = readonly [es: string, ca: string, en: string]
type Seed = Omit<
  ExerciseSeed,
  | 'name'
  | 'summary'
  | 'instructions'
  | 'cues'
  | 'mistakes'
  | 'stopSignals'
  | 'methods'
> & {
  name: Words
  summary: Words
  steps: readonly Words[]
  cues: readonly Words[]
  mistakes: readonly Words[]
  stop: Words
}

const text = ([es, ca, en]: Words) => ({ es, ca, en })
const list = (lines: readonly Words[]) => ({
  es: lines.map(([es]) => es),
  ca: lines.map(([, ca]) => ca),
  en: lines.map(([, , en]) => en),
})

/** Postura mantenida: misma ficha para todas y sin impacto. */
const stretch = ({ steps, stop, ...seed }: Seed) =>
  defineExercise({
    timing: ['dedicated', 'night', 'post-workout'],
    phases: ['cooldown', 'recovery'],
    complexity: 1,
    impact: 'none',
    unilateral: seed.prescription.perSide,
    evidenceLevel: 'limited',
    sourceId: 'S2',
    ...seed,
    name: text(seed.name),
    summary: text(seed.summary),
    instructions: list(steps),
    cues: list(seed.cues),
    mistakes: list(seed.mistakes),
    stopSignals: text(stop),
    methods: ['static'],
  })

const KNEE_STOP: Words = [
  'Dolor en la rodilla o pinzazo en la ingle.',
  'Dolor al genoll o pinçament a l’engonal.',
  'Knee pain or a pinch in the groin.',
]
const BACK_STOP: Words = [
  'Dolor lumbar, hormigueo o dolor que baja por la pierna.',
  'Dolor lumbar, formigueig o dolor que baixa per la cama.',
  'Low-back pain, tingling or pain running down the leg.',
]
const SHOULDER_STOP: Words = [
  'Dolor en el hombro u hormigueo en el brazo.',
  'Dolor a l’espatlla o formigueig al braç.',
  'Shoulder pain or tingling in the arm.',
]

/** Posturas mantenidas: las que ganan rango y las que cierran el día. */
export const stretchExercises = [
  stretch({
    id: 'side-childs-pose',
    name: [
      'Postura del niño lateral',
      'Postura del nen lateral',
      'Side child’s pose',
    ],
    summary: [
      'Estira el dorsal y el costado sentado sobre los talones.',
      'Estira el dorsal i el costat assegut sobre els talons.',
      'Stretches the lat and side body while sitting on the heels.',
    ],
    steps: [
      [
        'Siéntate sobre los talones y lleva las manos lejos por delante.',
        'Seu sobre els talons i porta les mans lluny per davant.',
        'Sit on your heels and reach your hands far in front.',
      ],
      [
        'Camina con las manos hacia un lado sin mover la cadera.',
        'Camina amb les mans cap a un costat sense moure el maluc.',
        'Walk your hands to one side without moving the hips.',
      ],
      [
        'Respira hacia el costado que se abre y deja caer el pecho.',
        'Respira cap al costat que s’obre i deixa caure el pit.',
        'Breathe into the open side and let the chest sink.',
      ],
    ],
    cues: [
      ['Cadera en los talones.', 'Maluc als talons.', 'Hips on the heels.'],
      [
        'Mano larga, hombro suelto.',
        'Mà llarga, espatlla relaxada.',
        'Long hand, loose shoulder.',
      ],
    ],
    mistakes: [
      [
        'Levantar la cadera al ir de lado.',
        'Aixecar el maluc en anar de costat.',
        'Lifting the hips when going sideways.',
      ],
      ['Encoger el hombro.', 'Encongir l’espatlla.', 'Shrugging the shoulder.'],
    ],
    stop: SHOULDER_STOP,
    regions: ['thoracic-spine', 'shoulder-scapula'],
    goals: ['recovery', 'general-mobility', 'shoulder-flexion'],
    capacities: ['shoulder-flexion', 'spinal-flexion'],
    prescription: hold(2, 30),
    alternatives: ['puppy-stretch', 'standing-side-bend-stretch'],
    aliases: ['child pose lateral', 'balasana lateral'],
  }),
  stretch({
    id: 'supine-twist-hold',
    name: ['Giro tumbado', 'Gir estirat', 'Supine twist'],
    summary: [
      'Giro suave de la espalda y el glúteo, tumbado y sin esfuerzo.',
      'Gir suau de l’esquena i el gluti, estirat i sense esforç.',
      'Gentle twist for the back and glute, lying down with no effort.',
    ],
    steps: [
      [
        'Túmbate boca arriba con las rodillas dobladas.',
        'Estira’t de cara amunt amb els genolls doblegats.',
        'Lie on your back with the knees bent.',
      ],
      [
        'Deja caer las rodillas a un lado y abre el brazo contrario.',
        'Deixa caure els genolls a un costat i obre el braç contrari.',
        'Let the knees fall to one side and open the opposite arm.',
      ],
      [
        'Suelta el peso con cada exhalación.',
        'Deixa anar el pes amb cada exhalació.',
        'Release your weight with every exhale.',
      ],
    ],
    cues: [
      [
        'El hombro busca el suelo sin empujar.',
        'L’espatlla busca el terra sense empènyer.',
        'The shoulder seeks the floor without pushing.',
      ],
      ['Exhala largo.', 'Exhala llarg.', 'Exhale long.'],
    ],
    mistakes: [
      [
        'Forzar las rodillas con la mano.',
        'Forçar els genolls amb la mà.',
        'Forcing the knees down with the hand.',
      ],
      [
        'Aguantar la respiración.',
        'Aguantar la respiració.',
        'Holding your breath.',
      ],
    ],
    stop: BACK_STOP,
    regions: ['thoracic-spine', 'hip-adductors'],
    movements: ['rotation'],
    goals: ['recovery', 'general-mobility', 'thoracic-rotation'],
    capacities: ['thoracic-rotation'],
    prescription: hold(2, 30),
    alternatives: ['open-book', 'knees-to-chest-stretch'],
    contraindicationTags: ['acute-back-pain'],
    aliases: ['torsión supina'],
  }),
  stretch({
    id: 'ninety-ninety-hold',
    name: ['90/90 mantenido', '90/90 mantingut', '90/90 hold'],
    summary: [
      'Rotación de cadera sentado, con las dos rodillas a 90°.',
      'Rotació de maluc assegut, amb els dos genolls a 90°.',
      'Seated hip rotation with both knees at 90°.',
    ],
    steps: [
      [
        'Siéntate con una pierna doblada delante y la otra al lado.',
        'Seu amb una cama doblegada davant i l’altra al costat.',
        'Sit with one leg bent in front and the other to the side.',
      ],
      [
        'Alarga la espalda y gira el pecho hacia la espinilla de delante.',
        'Allarga l’esquena i gira el pit cap a la canyella de davant.',
        'Lengthen your back and turn the chest toward the front shin.',
      ],
      [
        'Inclínate un poco desde la cadera y mantén.',
        'Inclina’t una mica des del maluc i mantén.',
        'Lean slightly from the hips and hold.',
      ],
    ],
    cues: [
      ['Espalda larga.', 'Esquena llarga.', 'Long back.'],
      [
        'Si la cadera se levanta, siéntate sobre un cojín.',
        'Si el maluc s’aixeca, seu sobre un coixí.',
        'If the hip lifts, sit on a cushion.',
      ],
    ],
    mistakes: [
      [
        'Encorvarse para bajar más.',
        'Encorbar-se per baixar més.',
        'Rounding the back to go lower.',
      ],
      ['Forzar la rodilla.', 'Forçar el genoll.', 'Forcing the knee.'],
    ],
    stop: KNEE_STOP,
    regions: ['hip-adductors'],
    goals: ['hip-rotation', 'general-mobility'],
    capacities: ['hip-rotation'],
    prescription: hold(2, 40),
    alternatives: ['piriformis-stretch', 'pigeon-stretch'],
    progressions: ['pigeon-stretch'],
    contraindicationTags: ['acute-hip-pain', 'acute-knee-pain'],
    aliases: ['90/90 estático'],
  }),
  stretch({
    id: 'pigeon-stretch',
    name: ['Paloma', 'Colom', 'Pigeon stretch'],
    summary: [
      'Postura larga para glúteo y rotadores de la cadera.',
      'Postura llarga per a gluti i rotadors del maluc.',
      'Long hold for the glutes and hip rotators.',
    ],
    steps: [
      [
        'Desde cuatro apoyos, lleva una rodilla hacia la mano del mismo lado.',
        'Des de quatre suports, porta un genoll cap a la mà del mateix costat.',
        'From all fours, bring one knee toward the hand on the same side.',
      ],
      [
        'Estira la otra pierna hacia atrás y nivela la cadera.',
        'Estira l’altra cama cap enrere i anivella el maluc.',
        'Extend the other leg behind you and level the hips.',
      ],
      [
        'Baja el tronco sobre las manos hasta notar tensión en el glúteo.',
        'Baixa el tronc sobre les mans fins a notar tensió al gluti.',
        'Lower your torso over your hands until you feel the glute.',
      ],
    ],
    cues: [
      [
        'La tensión va en el glúteo, nunca en la rodilla.',
        'La tensió va al gluti, mai al genoll.',
        'Tension belongs in the glute, never in the knee.',
      ],
      [
        'Un cojín bajo la cadera ayuda.',
        'Un coixí sota el maluc ajuda.',
        'A cushion under the hip helps.',
      ],
    ],
    mistakes: [
      [
        'Dejarse caer hacia un lado.',
        'Deixar-se caure cap a un costat.',
        'Collapsing to one side.',
      ],
      [
        'Girar la espinilla a la fuerza.',
        'Girar la canyella a la força.',
        'Forcing the shin angle.',
      ],
    ],
    stop: KNEE_STOP,
    regions: ['hip-adductors'],
    goals: ['hip-rotation', 'general-mobility'],
    capacities: ['hip-rotation', 'hip-extension'],
    complexity: 2,
    prescription: hold(2, 40),
    alternatives: ['piriformis-stretch', 'ninety-ninety-hold'],
    regressions: ['piriformis-stretch', 'ninety-ninety-hold'],
    contraindicationTags: ['acute-hip-pain', 'acute-knee-pain'],
    aliases: ['pigeon'],
  }),
  stretch({
    id: 'frog-stretch',
    name: ['Rana', 'Granota', 'Frog stretch'],
    summary: [
      'Abre los aductores con las rodillas anchas y la cadera atrás.',
      'Obre els adductors amb els genolls amples i el maluc enrere.',
      'Opens the adductors with wide knees and the hips back.',
    ],
    steps: [
      [
        'Apoya antebrazos y rodillas, con las rodillas bien separadas.',
        'Recolza avantbraços i genolls, amb els genolls ben separats.',
        'Rest on forearms and knees, with the knees wide apart.',
      ],
      [
        'Pon los pies en línea con las rodillas, con las puntas hacia fuera.',
        'Posa els peus en línia amb els genolls, amb les puntes cap enfora.',
        'Line the feet up with the knees, toes pointing out.',
      ],
      [
        'Lleva la cadera hacia atrás despacio y quédate ahí.',
        'Porta el maluc cap enrere a poc a poc i queda’t-hi.',
        'Ease the hips back slowly and stay there.',
      ],
    ],
    cues: [
      [
        'Algo blando bajo las rodillas.',
        'Alguna cosa tova sota els genolls.',
        'Something soft under the knees.',
      ],
      [
        'Espalda larga, abdomen suave.',
        'Esquena llarga, abdomen suau.',
        'Long back, soft belly.',
      ],
    ],
    mistakes: [
      [
        'Hundir la zona lumbar.',
        'Enfonsar la zona lumbar.',
        'Letting the low back sag.',
      ],
      ['Abrir de golpe.', 'Obrir de cop.', 'Opening too fast.'],
    ],
    stop: KNEE_STOP,
    regions: ['hip-adductors'],
    goals: ['adductor-length', 'general-mobility'],
    capacities: ['adductor-length', 'hip-abduction'],
    complexity: 2,
    prescription: hold(2, 40, false),
    alternatives: ['adductor-sumo-stretch', 'butterfly-stretch'],
    regressions: ['butterfly-stretch', 'adductor-rock-back'],
    contraindicationTags: ['acute-adductor-pain', 'acute-knee-pain'],
    aliases: ['frog'],
  }),
  stretch({
    id: 'butterfly-stretch',
    name: ['Mariposa', 'Papallona', 'Butterfly stretch'],
    summary: [
      'Aductores sentado, con las plantas de los pies juntas.',
      'Adductors assegut, amb les plantes dels peus juntes.',
      'Seated adductor stretch with the soles together.',
    ],
    steps: [
      [
        'Siéntate y junta las plantas de los pies.',
        'Seu i ajunta les plantes dels peus.',
        'Sit down and bring the soles of your feet together.',
      ],
      [
        'Alarga la espalda y deja caer las rodillas hacia fuera.',
        'Allarga l’esquena i deixa caure els genolls cap enfora.',
        'Lengthen your back and let the knees fall out.',
      ],
      [
        'Inclínate desde la cadera sin redondear la espalda.',
        'Inclina’t des del maluc sense arrodonir l’esquena.',
        'Lean from the hips without rounding the back.',
      ],
    ],
    cues: [
      [
        'Pecho adelante, no cabeza abajo.',
        'Pit endavant, no cap avall.',
        'Chest forward, not head down.',
      ],
      [
        'Acerca los talones si quieres más.',
        'Acosta els talons si en vols més.',
        'Bring the heels closer for more.',
      ],
    ],
    mistakes: [
      [
        'Rebotar con las rodillas.',
        'Rebotar amb els genolls.',
        'Bouncing the knees.',
      ],
      [
        'Empujar las rodillas con las manos.',
        'Empènyer els genolls amb les mans.',
        'Pushing the knees with your hands.',
      ],
    ],
    stop: KNEE_STOP,
    regions: ['hip-adductors'],
    goals: ['adductor-length', 'hip-rotation', 'recovery'],
    capacities: ['adductor-length'],
    prescription: hold(2, 40, false),
    alternatives: ['frog-stretch', 'adductor-sumo-stretch'],
    progressions: ['frog-stretch'],
    contraindicationTags: ['acute-adductor-pain'],
    aliases: ['butterfly', 'zapatero'],
  }),
  stretch({
    id: 'lizard-stretch',
    name: ['Lagarto', 'Llangardaix', 'Lizard stretch'],
    summary: [
      'Zancada baja con las manos dentro: ingle y flexor de cadera.',
      'Gambada baixa amb les mans a dins: engonal i flexor de maluc.',
      'Low lunge with the hands inside: groin and hip flexor.',
    ],
    steps: [
      [
        'Da un paso largo y apoya la rodilla de atrás.',
        'Fes un pas llarg i recolza el genoll del darrere.',
        'Take a long step and rest the back knee down.',
      ],
      [
        'Lleva las dos manos al suelo por dentro del pie de delante.',
        'Porta les dues mans a terra per dins del peu de davant.',
        'Place both hands on the floor inside the front foot.',
      ],
      [
        'Baja la cadera hacia delante y respira.',
        'Baixa el maluc cap endavant i respira.',
        'Sink the hips forward and breathe.',
      ],
    ],
    cues: [
      [
        'La rodilla de delante mira a la punta del pie.',
        'El genoll de davant mira la punta del peu.',
        'The front knee points over the toes.',
      ],
      ['Pie entero apoyado.', 'Peu sencer recolzat.', 'Whole foot down.'],
    ],
    mistakes: [
      [
        'Hundir los hombros.',
        'Enfonsar les espatlles.',
        'Sinking into the shoulders.',
      ],
      [
        'Levantar el talón de delante.',
        'Aixecar el taló de davant.',
        'Lifting the front heel.',
      ],
    ],
    stop: KNEE_STOP,
    regions: ['hip-adductors'],
    movements: ['hinge'],
    goals: ['hip-rotation', 'adductor-length', 'general-mobility'],
    capacities: ['hip-extension', 'adductor-length'],
    complexity: 2,
    prescription: hold(2, 40),
    alternatives: ['half-kneeling-hip-flexor-glute-squeeze', 'couch-stretch'],
    regressions: ['half-kneeling-hip-flexor-glute-squeeze'],
    contraindicationTags: ['acute-hip-pain', 'acute-groin-pain'],
    aliases: ['lizard'],
  }),
  stretch({
    id: 'standing-quad-stretch',
    name: ['Cuádriceps de pie', 'Quàdriceps dret', 'Standing quad stretch'],
    summary: [
      'Talón al glúteo con apoyo en la pared.',
      'Taló al gluti amb suport a la paret.',
      'Heel to glute with support from the wall.',
    ],
    steps: [
      [
        'Apoya una mano en la pared y coge el pie del otro lado.',
        'Recolza una mà a la paret i agafa el peu de l’altre costat.',
        'Rest one hand on the wall and hold the foot on the other side.',
      ],
      [
        'Junta las rodillas y mete la pelvis.',
        'Ajunta els genolls i posa la pelvis a dins.',
        'Bring the knees together and tuck the pelvis.',
      ],
      [
        'Acerca el talón al glúteo sin tirar de la rodilla.',
        'Acosta el taló al gluti sense estirar el genoll.',
        'Bring the heel toward the glute without yanking the knee.',
      ],
    ],
    cues: [
      ['Glúteo activo.', 'Gluti actiu.', 'Glute on.'],
      ['Rodilla hacia el suelo.', 'Genoll cap a terra.', 'Knee points down.'],
    ],
    mistakes: [
      ['Arquear la lumbar.', 'Arquejar la lumbar.', 'Arching the low back.'],
      [
        'Abrir la rodilla hacia fuera.',
        'Obrir el genoll cap enfora.',
        'Letting the knee drift out.',
      ],
    ],
    stop: KNEE_STOP,
    regions: ['knee', 'hip-adductors'],
    goals: ['knee-control', 'general-mobility'],
    capacities: ['hip-extension'],
    equipment: ['wall'],
    prescription: hold(2, 30),
    alternatives: ['couch-stretch'],
    progressions: ['couch-stretch'],
    contraindicationTags: ['acute-knee-pain'],
    aliases: ['talón al glúteo'],
  }),
  stretch({
    id: 'supine-hamstring-stretch',
    name: [
      'Isquios tumbado',
      'Isquiotibials estirat',
      'Supine hamstring stretch',
    ],
    summary: [
      'Isquiotibiales con la espalda apoyada y la pierna arriba.',
      'Isquiotibials amb l’esquena recolzada i la cama amunt.',
      'Hamstrings with the back supported and one leg up.',
    ],
    steps: [
      [
        'Túmbate y coge una pierna por detrás del muslo.',
        'Estira’t i agafa una cama per darrere de la cuixa.',
        'Lie down and hold one leg behind the thigh.',
      ],
      [
        'Estira la rodilla poco a poco hacia el techo.',
        'Estira el genoll a poc a poc cap al sostre.',
        'Slowly straighten the knee toward the ceiling.',
      ],
      [
        'Si no llegas, pasa una toalla por el pie.',
        'Si no hi arribes, passa una tovallola pel peu.',
        'If you cannot reach, loop a towel around the foot.',
      ],
    ],
    cues: [
      [
        'La cadera se queda en el suelo.',
        'El maluc es queda a terra.',
        'The hips stay on the floor.',
      ],
      [
        'Rodilla casi recta, sin bloquear.',
        'Genoll gairebé recte, sense bloquejar.',
        'Knee almost straight, not locked.',
      ],
    ],
    mistakes: [
      [
        'Levantar la cabeza y los hombros.',
        'Aixecar el cap i les espatlles.',
        'Lifting the head and shoulders.',
      ],
      ['Tirar a tirones.', 'Estirar a estrebades.', 'Pulling in jerks.'],
    ],
    stop: BACK_STOP,
    regions: ['hip-adductors'],
    movements: ['hinge'],
    goals: ['general-mobility', 'recovery', 'knee-control'],
    capacities: ['hamstring-length', 'hip-flexion'],
    prescription: hold(2, 40),
    alternatives: ['hamstring-hinge-stretch', 'half-split-stretch'],
    contraindicationTags: ['acute-hamstring-pain'],
    aliases: ['estiramiento de isquiotibiales tumbado'],
  }),
  stretch({
    id: 'half-split-stretch',
    name: ['Medio spagat', 'Mig espagat', 'Half split'],
    summary: [
      'Isquiotibiales y gemelo con una rodilla en el suelo.',
      'Isquiotibials i bessó amb un genoll a terra.',
      'Hamstrings and calf with one knee on the floor.',
    ],
    steps: [
      [
        'Apoya una rodilla y estira la otra pierna delante, talón al suelo.',
        'Recolza un genoll i estira l’altra cama davant, taló a terra.',
        'Rest one knee down and extend the other leg in front, heel down.',
      ],
      [
        'Lleva la cadera hacia atrás con la espalda larga.',
        'Porta el maluc cap enrere amb l’esquena llarga.',
        'Move the hips back with a long back.',
      ],
      [
        'Inclina el pecho hacia el pie hasta notar tensión.',
        'Inclina el pit cap al peu fins a notar tensió.',
        'Tip the chest toward the foot until you feel tension.',
      ],
    ],
    cues: [
      ['Punta del pie arriba.', 'Punta del peu amunt.', 'Toes up.'],
      [
        'Dobla desde la cadera.',
        'Doblega des del maluc.',
        'Hinge from the hips.',
      ],
    ],
    mistakes: [
      ['Redondear la espalda.', 'Arrodonir l’esquena.', 'Rounding the back.'],
      [
        'Bloquear la rodilla con fuerza.',
        'Bloquejar el genoll amb força.',
        'Locking the knee hard.',
      ],
    ],
    stop: BACK_STOP,
    regions: ['hip-adductors', 'knee'],
    movements: ['hinge'],
    goals: ['general-mobility', 'knee-control'],
    capacities: ['hamstring-length', 'gastrocnemius-soleus'],
    complexity: 2,
    prescription: hold(2, 40),
    alternatives: ['supine-hamstring-stretch', 'hamstring-hinge-stretch'],
    regressions: ['supine-hamstring-stretch'],
    contraindicationTags: ['acute-hamstring-pain', 'acute-knee-pain'],
    aliases: ['half split', 'ardha hanumanasana'],
  }),
  stretch({
    id: 'seated-straddle-stretch',
    name: [
      'Piernas abiertas sentado',
      'Cames obertes assegut',
      'Seated straddle',
    ],
    summary: [
      'Aductores e isquiotibiales a la vez, sentado en el suelo.',
      'Adductors i isquiotibials alhora, assegut a terra.',
      'Adductors and hamstrings together, sitting on the floor.',
    ],
    steps: [
      [
        'Siéntate con las piernas abiertas y las puntas arriba.',
        'Seu amb les cames obertes i les puntes amunt.',
        'Sit with the legs wide and the toes up.',
      ],
      [
        'Alarga la espalda y pon las manos delante.',
        'Allarga l’esquena i posa les mans davant.',
        'Lengthen your back and place the hands in front.',
      ],
      [
        'Camina con las manos hacia delante desde la cadera.',
        'Camina amb les mans cap endavant des del maluc.',
        'Walk the hands forward, moving from the hips.',
      ],
    ],
    cues: [
      ['Rótulas al techo.', 'Ròtules al sostre.', 'Kneecaps to the ceiling.'],
      [
        'Dobla un poco las rodillas si la espalda se redondea.',
        'Doblega una mica els genolls si l’esquena s’arrodoneix.',
        'Bend the knees slightly if your back rounds.',
      ],
    ],
    mistakes: [
      [
        'Dejar que las rodillas caigan hacia dentro.',
        'Deixar que els genolls caiguin cap endins.',
        'Letting the knees roll in.',
      ],
      [
        'Buscar el suelo con la cabeza.',
        'Buscar el terra amb el cap.',
        'Reaching for the floor with your head.',
      ],
    ],
    stop: KNEE_STOP,
    regions: ['hip-adductors'],
    movements: ['hinge'],
    goals: ['adductor-length', 'general-mobility'],
    capacities: ['adductor-length', 'hamstring-length'],
    complexity: 2,
    prescription: hold(2, 40, false),
    alternatives: ['frog-stretch', 'adductor-sumo-stretch'],
    regressions: ['butterfly-stretch'],
    contraindicationTags: ['acute-adductor-pain', 'acute-hamstring-pain'],
    aliases: ['pancake', 'straddle'],
  }),
  stretch({
    id: 'sphinx-stretch',
    name: ['Esfinge', 'Esfinx', 'Sphinx'],
    summary: [
      'Extensión suave de la espalda, boca abajo sobre los antebrazos.',
      'Extensió suau de l’esquena, de bocaterrosa sobre els avantbraços.',
      'Gentle back extension, face down on the forearms.',
    ],
    steps: [
      [
        'Túmbate boca abajo con los codos bajo los hombros.',
        'Estira’t de bocaterrosa amb els colzes sota les espatlles.',
        'Lie face down with the elbows under the shoulders.',
      ],
      [
        'Alarga el pecho hacia delante y arriba.',
        'Allarga el pit cap endavant i amunt.',
        'Lengthen the chest forward and up.',
      ],
      [
        'Deja la cadera y las piernas pesadas en el suelo.',
        'Deixa el maluc i les cames pesats a terra.',
        'Keep the hips and legs heavy on the floor.',
      ],
    ],
    cues: [
      [
        'Hombros lejos de las orejas.',
        'Espatlles lluny de les orelles.',
        'Shoulders away from the ears.',
      ],
      ['Nuca larga.', 'Clatell llarg.', 'Long neck.'],
    ],
    mistakes: [
      [
        'Empujar hasta notar la lumbar cargada.',
        'Empènyer fins a notar la lumbar carregada.',
        'Pushing until the low back feels loaded.',
      ],
      [
        'Echar la cabeza atrás.',
        'Tirar el cap enrere.',
        'Throwing the head back.',
      ],
    ],
    stop: BACK_STOP,
    regions: ['thoracic-spine'],
    goals: ['thoracic-extension', 'recovery'],
    capacities: ['spinal-extension', 'thoracic-extension'],
    prescription: hold(2, 30, false),
    alternatives: ['wall-thoracic-extension', 'puppy-stretch'],
    contraindicationTags: ['acute-low-back-pain'],
    aliases: ['sphinx pose'],
  }),
  stretch({
    id: 'puppy-stretch',
    name: ['Cachorro', 'Cadell', 'Puppy pose'],
    summary: [
      'Hombros y espalda alta: el pecho baja con los brazos largos.',
      'Espatlles i esquena alta: el pit baixa amb els braços llargs.',
      'Shoulders and upper back: the chest sinks with long arms.',
    ],
    steps: [
      [
        'Desde cuatro apoyos, camina con las manos hacia delante.',
        'Des de quatre suports, camina amb les mans cap endavant.',
        'From all fours, walk your hands forward.',
      ],
      [
        'Mantén la cadera encima de las rodillas.',
        'Mantén el maluc a sobre dels genolls.',
        'Keep the hips over the knees.',
      ],
      [
        'Deja que el pecho baje hacia el suelo.',
        'Deixa que el pit baixi cap a terra.',
        'Let the chest melt toward the floor.',
      ],
    ],
    cues: [
      [
        'Brazos largos y activos.',
        'Braços llargs i actius.',
        'Long, active arms.',
      ],
      ['Costillas recogidas.', 'Costelles recollides.', 'Ribs tucked in.'],
    ],
    mistakes: [
      [
        'Sentarse sobre los talones.',
        'Seure sobre els talons.',
        'Sitting back on the heels.',
      ],
      [
        'Colgarse de la lumbar.',
        'Penjar-se de la lumbar.',
        'Hanging on the low back.',
      ],
    ],
    stop: SHOULDER_STOP,
    regions: ['shoulder-scapula', 'thoracic-spine'],
    movements: ['overhead'],
    goals: ['shoulder-flexion', 'thoracic-extension', 'recovery'],
    capacities: ['shoulder-flexion', 'thoracic-extension'],
    prescription: hold(2, 40, false),
    alternatives: ['side-childs-pose', 'wall-lat-stretch'],
    contraindicationTags: ['acute-shoulder-pain'],
    aliases: ['perro cachorro'],
  }),
  stretch({
    id: 'wall-pec-stretch',
    name: ['Pectoral en la pared', 'Pectoral a la paret', 'Wall pec stretch'],
    summary: [
      'Abre el pecho con el antebrazo apoyado en la pared.',
      'Obre el pit amb l’avantbraç recolzat a la paret.',
      'Opens the chest with the forearm resting on the wall.',
    ],
    steps: [
      [
        'Ponte de lado a la pared y apoya el antebrazo, codo a la altura del hombro.',
        'Posa’t de costat a la paret i recolza l’avantbraç, colze a l’alçada de l’espatlla.',
        'Stand side-on to the wall and rest the forearm, elbow at shoulder height.',
      ],
      [
        'Gira el pecho despacio hacia el otro lado.',
        'Gira el pit a poc a poc cap a l’altre costat.',
        'Slowly turn the chest away.',
      ],
      [
        'Para cuando notes tensión en el pecho y respira.',
        'Atura’t quan notis tensió al pit i respira.',
        'Stop when you feel the chest and breathe.',
      ],
    ],
    cues: [
      ['Hombro bajo.', 'Espatlla baixa.', 'Shoulder down.'],
      [
        'Gira el cuerpo entero, no solo el cuello.',
        'Gira el cos sencer, no només el coll.',
        'Turn the whole body, not just the neck.',
      ],
    ],
    mistakes: [
      [
        'Adelantar el hombro.',
        'Avançar l’espatlla.',
        'Letting the shoulder roll forward.',
      ],
      ['Arquear la lumbar.', 'Arquejar la lumbar.', 'Arching the low back.'],
    ],
    stop: SHOULDER_STOP,
    regions: ['shoulder-scapula'],
    goals: [
      'shoulder-external-rotation',
      'shoulder-flexion',
      'general-mobility',
    ],
    capacities: ['shoulder-rotation'],
    equipment: ['wall'],
    prescription: hold(2, 30),
    alternatives: ['puppy-stretch', 'cross-body-posterior-shoulder-stretch'],
    contraindicationTags: ['acute-shoulder-pain'],
    aliases: ['estiramiento de pecho en la pared'],
  }),
  stretch({
    id: 'wall-lat-stretch',
    name: ['Dorsal en la pared', 'Dorsal a la paret', 'Wall lat stretch'],
    summary: [
      'Manos en la pared y cadera atrás: dorsal, tríceps y espalda alta.',
      'Mans a la paret i maluc enrere: dorsal, tríceps i esquena alta.',
      'Hands on the wall and hips back: lats, triceps and upper back.',
    ],
    steps: [
      [
        'Apoya las manos en la pared a la altura del pecho.',
        'Recolza les mans a la paret a l’alçada del pit.',
        'Place your hands on the wall at chest height.',
      ],
      [
        'Camina hacia atrás y lleva la cadera lejos.',
        'Camina cap enrere i porta el maluc lluny.',
        'Walk back and send the hips away.',
      ],
      [
        'Baja el pecho entre los brazos con la nuca suelta.',
        'Baixa el pit entre els braços amb el clatell relaxat.',
        'Lower the chest between the arms with a loose neck.',
      ],
    ],
    cues: [
      ['Brazos largos.', 'Braços llargs.', 'Long arms.'],
      [
        'Rodillas un poco dobladas si tira por detrás.',
        'Genolls una mica doblegats si estira per darrere.',
        'Bend the knees a little if the legs pull.',
      ],
    ],
    mistakes: [
      ['Doblar los codos.', 'Doblegar els colzes.', 'Bending the elbows.'],
      [
        'Encoger los hombros.',
        'Encongir les espatlles.',
        'Shrugging the shoulders.',
      ],
    ],
    stop: SHOULDER_STOP,
    regions: ['shoulder-scapula', 'thoracic-spine'],
    movements: ['overhead', 'hinge'],
    goals: ['shoulder-flexion', 'thoracic-extension', 'general-mobility'],
    capacities: ['shoulder-flexion', 'thoracic-extension'],
    equipment: ['wall'],
    prescription: hold(2, 30, false),
    alternatives: ['puppy-stretch', 'side-childs-pose'],
    contraindicationTags: ['acute-shoulder-pain'],
    aliases: ['estiramiento de dorsal ancho'],
  }),
  stretch({
    id: 'kneeling-toe-stretch',
    name: [
      'Planta del pie de rodillas',
      'Planta del peu de genolls',
      'Kneeling toe stretch',
    ],
    summary: [
      'Estira la planta y los dedos del pie sentado sobre los talones.',
      'Estira la planta i els dits del peu assegut sobre els talons.',
      'Stretches the sole and toes while sitting on the heels.',
    ],
    steps: [
      [
        'Arrodíllate con los dedos de los pies doblados y apoyados.',
        'Agenolla’t amb els dits dels peus doblegats i recolzats.',
        'Kneel with your toes tucked under.',
      ],
      [
        'Lleva la cadera hacia los talones poco a poco.',
        'Porta el maluc cap als talons a poc a poc.',
        'Slowly bring the hips toward the heels.',
      ],
      [
        'Regula con las manos cuánto peso dejas caer.',
        'Regula amb les mans quant pes deixes caure.',
        'Use your hands to control how much weight you drop.',
      ],
    ],
    cues: [
      [
        'Todos los dedos apoyados, también el pequeño.',
        'Tots els dits recolzats, també el petit.',
        'All toes tucked, including the little one.',
      ],
      [
        'Empieza con poco peso.',
        'Comença amb poc pes.',
        'Start with little weight.',
      ],
    ],
    mistakes: [
      ['Sentarse de golpe.', 'Seure de cop.', 'Dropping down suddenly.'],
      [
        'Aguantar dolor en los dedos.',
        'Aguantar dolor als dits.',
        'Pushing through toe pain.',
      ],
    ],
    stop: [
      'Dolor en los dedos, el talón o la rodilla.',
      'Dolor als dits, el taló o el genoll.',
      'Toe, heel or knee pain.',
    ],
    regions: ['ankle-foot'],
    goals: ['ankle-dorsiflexion', 'general-mobility'],
    capacities: ['foot-intrinsic', 'plantar-flexion'],
    prescription: hold(2, 25, false),
    alternatives: ['soleus-stretch', 'toe-yoga'],
    contraindicationTags: ['acute-ankle-pain', 'acute-knee-pain'],
    aliases: ['estiramiento de fascia plantar'],
  }),
  stretch({
    id: 'knees-to-chest-stretch',
    name: ['Rodillas al pecho', 'Genolls al pit', 'Knees to chest'],
    summary: [
      'Suelta la zona lumbar y los glúteos, tumbado.',
      'Relaxa la zona lumbar i els glutis, estirat.',
      'Releases the low back and glutes, lying down.',
    ],
    steps: [
      [
        'Túmbate y lleva las dos rodillas hacia el pecho.',
        'Estira’t i porta els dos genolls cap al pit.',
        'Lie down and bring both knees toward the chest.',
      ],
      [
        'Abraza las piernas por debajo de las rodillas.',
        'Abraça les cames per sota dels genolls.',
        'Hug the legs just below the knees.',
      ],
      [
        'Acércalas un poco más al exhalar.',
        'Acosta-les una mica més en exhalar.',
        'Bring them slightly closer as you exhale.',
      ],
    ],
    cues: [
      [
        'Cabeza y hombros en el suelo.',
        'Cap i espatlles a terra.',
        'Head and shoulders down.',
      ],
      ['Suelta la mandíbula.', 'Relaxa la mandíbula.', 'Relax your jaw.'],
    ],
    mistakes: [
      ['Tirar con fuerza.', 'Estirar amb força.', 'Pulling hard.'],
      ['Tensar el cuello.', 'Tensar el coll.', 'Tensing the neck.'],
    ],
    stop: BACK_STOP,
    regions: ['thoracic-spine', 'hip-adductors'],
    goals: ['recovery', 'general-mobility'],
    capacities: ['spinal-flexion', 'hip-flexion'],
    prescription: hold(2, 30, false),
    alternatives: ['supine-twist-hold', 'piriformis-stretch'],
    contraindicationTags: ['acute-back-pain'],
    aliases: ['abrazo de rodillas'],
  }),
  stretch({
    id: 'standing-side-bend-stretch',
    name: [
      'Inclinación lateral de pie',
      'Inclinació lateral dret',
      'Standing side bend',
    ],
    summary: [
      'Alarga todo el costado, de la cadera a la mano.',
      'Allarga tot el costat, del maluc a la mà.',
      'Lengthens the whole side, from hip to hand.',
    ],
    steps: [
      [
        'De pie, levanta un brazo y apoya la otra mano en la cadera.',
        'Dret, aixeca un braç i recolza l’altra mà al maluc.',
        'Stand, raise one arm and rest the other hand on the hip.',
      ],
      [
        'Crece hacia arriba y luego inclínate hacia el otro lado.',
        'Creix cap amunt i després inclina’t cap a l’altre costat.',
        'Grow tall, then lean to the other side.',
      ],
      [
        'Respira hacia las costillas que se abren.',
        'Respira cap a les costelles que s’obren.',
        'Breathe into the ribs that open.',
      ],
    ],
    cues: [
      [
        'Los dos pies pesan igual.',
        'Els dos peus pesen igual.',
        'Equal weight on both feet.',
      ],
      ['Pecho al frente.', 'Pit al davant.', 'Chest facing forward.'],
    ],
    mistakes: [
      [
        'Girar el tronco hacia el suelo.',
        'Girar el tronc cap a terra.',
        'Rotating toward the floor.',
      ],
      [
        'Colapsar el costado corto.',
        'Col·lapsar el costat curt.',
        'Collapsing the short side.',
      ],
    ],
    stop: BACK_STOP,
    regions: ['thoracic-spine', 'shoulder-scapula'],
    goals: ['general-mobility', 'recovery', 'shoulder-flexion'],
    capacities: ['shoulder-flexion'],
    timing: ['morning', 'dedicated', 'night', 'post-workout'],
    prescription: hold(2, 25),
    alternatives: ['side-childs-pose'],
    aliases: ['estiramiento lateral'],
  }),
]
