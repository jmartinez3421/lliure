import type { MeditationProtocol, Text } from './types'

type Line = readonly [es: string, ca: string, en: string]
type Timed = readonly [seconds: number, ...line: Line]
type Block = {
  readonly weight?: number
  readonly min: number
  readonly say: Line
  readonly remind?: readonly Line[]
}

const text = ([es, ca, en]: Line): Text => ({ es, ca, en })

/** Escribe una meditación en orden; los ids de las indicaciones salen solos. */
function meditation(
  input: Pick<MeditationProtocol, 'slug' | 'posture' | 'minutes'> & {
    name: Line
    summary: Line
    about: Line
    intro: readonly Timed[]
    core: readonly Block[]
    outro: readonly Timed[]
  },
): MeditationProtocol {
  const cues: Record<string, Text> = {}
  const add = (id: string, line: Line) => {
    cues[id] = text(line)
    return id
  }
  const timed = (part: string, lines: readonly Timed[]) =>
    lines.map(([seconds, es, ca, en], index) => ({
      id: add(`${part}-${index + 1}`, [es, ca, en]),
      seconds,
    }))
  return {
    kind: 'meditation',
    slug: input.slug,
    posture: input.posture,
    minutes: input.minutes,
    name: text(input.name),
    summary: text(input.summary),
    about: text(input.about),
    spec: {
      intro: timed('intro', input.intro),
      core: input.core.map((block, index) => ({
        cue: add(`core-${index + 1}`, block.say),
        weight: block.weight ?? 1,
        minSeconds: block.min,
        anchors: block.remind?.map((line, reminder) =>
          add(`core-${index + 1}-${reminder + 1}`, line),
        ),
      })),
      outro: timed('outro', input.outro),
    },
    cues,
  }
}

export const meditationProtocols: readonly MeditationProtocol[] = [
  meditation({
    slug: 'trench-reset',
    posture: 'lotus',
    minutes: [2, 3, 5],
    name: ['Reset de Trinchera', 'Reset de Trinxera', 'Trench Reset'],
    summary: [
      'Una pausa mínima en mitad del lío.',
      'Una pausa mínima enmig de l’embolic.',
      'A tiny break in the middle of the mess.',
    ],
    about: [
      'Tres puntos de apoyo, tres exhalaciones y soltar hombros y mandíbula. Se hace en la silla, sin que nadie se entere.',
      'Tres punts de suport, tres exhalacions i deixar anar espatlles i mandíbula. Es fa a la cadira, sense que ningú se n’adoni.',
      'Three points of contact, three exhales, then let go of shoulders and jaw. You can do it in your chair and nobody will notice.',
    ],
    intro: [
      [
        15,
        'Para un momento. Lo que tenías entre manos seguirá ahí, qué remedio.',
        'Para un moment. El que tenies entre mans continuarà allà, quin remei.',
        'Stop for a moment. Whatever you were doing will still be there, no doubt about it.',
      ],
      [
        15,
        'Siéntate como estés. Ojos cerrados o mirando a un punto fijo.',
        'Seu tal com estàs. Ulls tancats o mirant un punt fix.',
        'Sit however you are. Eyes closed or resting on one spot.',
      ],
    ],
    core: [
      {
        min: 20,
        say: [
          'Busca tres apoyos: los pies en el suelo, el peso en la silla, las manos donde estén.',
          'Busca tres suports: els peus a terra, el pes a la cadira, les mans on siguin.',
          'Find three points of contact: feet on the floor, weight on the chair, hands wherever they are.',
        ],
        remind: [
          [
            'Vuelve a los pies. No van a ninguna parte.',
            'Torna als peus. No van enlloc.',
            'Back to your feet. They are not going anywhere.',
          ],
        ],
      },
      {
        min: 20,
        say: [
          'Ahora tres exhalaciones largas. No fuerces la entrada: ocúpate solo de soltar.',
          'Ara tres exhalacions llargues. No forcis l’entrada: ocupa’t només de deixar anar.',
          'Now three long exhales. Do not force the inhale: just take care of letting go.',
        ],
        remind: [
          [
            'Otra más, sin prisa.',
            'Una altra, sense pressa.',
            'One more, no rush.',
          ],
        ],
      },
      {
        min: 20,
        say: [
          'Baja los hombros. Separa los dientes. Afloja la frente. Mira cuánto estabas apretando.',
          'Abaixa les espatlles. Separa les dents. Afluixa el front. Mira quant estaves prement.',
          'Drop your shoulders. Unclench your teeth. Loosen your forehead. Look how much you were gripping.',
        ],
        remind: [
          [
            'Repasa la mandíbula otra vez. Siempre vuelve a apretarse.',
            'Repassa la mandíbula un altre cop. Sempre torna a prémer-se.',
            'Check your jaw again. It always sneaks back.',
          ],
        ],
      },
    ],
    outro: [
      [
        15,
        'Mueve los dedos de las manos y de los pies.',
        'Mou els dits de les mans i dels peus.',
        'Wiggle your fingers and toes.',
      ],
      [
        15,
        'Abre los ojos. Vuelve al lío, pero elige tú por dónde empiezas.',
        'Obre els ulls. Torna a l’embolic, però tria tu per on comences.',
        'Open your eyes. Back to it, but you choose where to start.',
      ],
    ],
  }),
  meditation({
    slug: 'body-scan',
    posture: 'supine',
    minutes: [5, 10, 15],
    name: ['Escaneo Rebelde', 'Escaneig Rebel', 'Rebel Body Scan'],
    summary: [
      'De los pies a la cara, zona a zona.',
      'Dels peus a la cara, zona a zona.',
      'From feet to face, one area at a time.',
    ],
    about: [
      'Recorres el cuerpo con la atención y notas dónde estás apretando sin saberlo. Va muy bien después de una sesión de movilidad.',
      'Recorres el cos amb l’atenció i notes on estàs prement sense saber-ho. Va molt bé després d’una sessió de mobilitat.',
      'You move your attention through your body and notice where you are gripping without knowing it. Great after a mobility session.',
    ],
    intro: [
      [
        14,
        'Túmbate boca arriba o quédate en la silla. Cómodo, no heroico.',
        'Estira’t panxa enlaire o queda’t a la cadira. Amb comoditat, sense heroïcitats.',
        'Lie on your back or stay in the chair. Comfortable, not heroic.',
      ],
      [
        13,
        'Deja que el suelo haga su trabajo. Tú no tienes que sostener nada.',
        'Deixa que el terra faci la seva feina. Tu no has de sostenir res.',
        'Let the floor do its job. You do not have to hold anything up.',
      ],
      [
        13,
        'No hay que sentir nada especial. Solo mirar qué hay.',
        'No cal sentir res especial. Només mirar què hi ha.',
        'You do not need to feel anything special. Just look at what is there.',
      ],
    ],
    core: [
      {
        min: 25,
        say: [
          'Empieza por los pies. Temperatura, peso, contacto. Lo que notes, vale.',
          'Comença pels peus. Temperatura, pes, contacte. El que notis, val.',
          'Start with your feet. Temperature, weight, contact. Whatever you notice counts.',
        ],
        remind: [
          [
            'Los dos pies a la vez. Sin moverlos.',
            'Tots dos peus alhora. Sense moure’ls.',
            'Both feet at once. Without moving them.',
          ],
          [
            '¿Se te ha ido la cabeza? Normal. Vuelve a los pies.',
            'Se t’ha escapat el cap? Normal. Torna als peus.',
            'Mind wandered off? Of course it did. Back to your feet.',
          ],
        ],
      },
      {
        min: 25,
        say: [
          'Sube por las piernas: gemelos, rodillas, muslos. Si algo está tenso, déjalo pesar.',
          'Puja per les cames: bessons, genolls, cuixes. Si alguna cosa està tensa, deixa-la pesar.',
          'Move up your legs: calves, knees, thighs. If something is tense, let it get heavy.',
        ],
        remind: [
          [
            'Compara una pierna con la otra. Sin corregir nada.',
            'Compara una cama amb l’altra. Sense corregir res.',
            'Compare one leg with the other. Nothing to fix.',
          ],
        ],
      },
      {
        weight: 1.2,
        min: 25,
        say: [
          'Ahora cadera y abdomen. Ahí se guarda mucha silla. Deja que la barriga se mueva sola.',
          'Ara maluc i abdomen. Aquí s’hi guarda molta cadira. Deixa que la panxa es mogui sola.',
          'Now hips and belly. A lot of chair time lives in there. Let your belly move on its own.',
        ],
        remind: [
          [
            'Nota cómo sube y baja, sin empujar.',
            'Nota com puja i baixa, sense empènyer.',
            'Notice it rise and fall, without pushing.',
          ],
          [
            'Afloja un poco más. Nadie está mirando.',
            'Afluixa una mica més. Ningú no mira.',
            'Loosen a little more. Nobody is watching.',
          ],
        ],
      },
      {
        weight: 1.2,
        min: 25,
        say: [
          'Espalda y hombros. Busca los puntos que tocan el suelo y los que no llegan.',
          'Esquena i espatlles. Busca els punts que toquen a terra i els que no hi arriben.',
          'Back and shoulders. Find the spots that touch the floor and the ones that do not.',
        ],
        remind: [
          [
            'Si los hombros han subido a las orejas, bájalos.',
            'Si les espatlles han pujat a les orelles, abaixa-les.',
            'If your shoulders have crept up to your ears, bring them down.',
          ],
        ],
      },
      {
        min: 20,
        say: [
          'Brazos y manos. Desde el codo hasta la punta de los dedos.',
          'Braços i mans. Des del colze fins a la punta dels dits.',
          'Arms and hands. From the elbow to the fingertips.',
        ],
        remind: [
          [
            'Abre un poco las manos. No estás sujetando nada.',
            'Obre una mica les mans. No estàs subjectant res.',
            'Open your hands a little. You are not holding anything.',
          ],
        ],
      },
      {
        min: 25,
        say: [
          'Cuello y cara. Separa los dientes, suelta la lengua, alisa la frente.',
          'Coll i cara. Separa les dents, deixa anar la llengua, allisa el front.',
          'Neck and face. Part your teeth, loosen your tongue, smooth your forehead.',
        ],
        remind: [
          [
            'Alrededor de los ojos también se aprieta.',
            'Al voltant dels ulls també es prem.',
            'We grip around the eyes too.',
          ],
          [
            'Quédate un rato con todo el cuerpo a la vez.',
            'Queda’t una estona amb tot el cos alhora.',
            'Stay with your whole body for a while.',
          ],
        ],
      },
    ],
    outro: [
      [
        12,
        'Respira un poco más hondo.',
        'Respira una mica més fons.',
        'Breathe a little deeper.',
      ],
      [
        12,
        'Mueve manos y pies. Estírate si te lo pide el cuerpo.',
        'Mou mans i peus. Estira’t si el cos t’ho demana.',
        'Move your hands and feet. Stretch if your body asks for it.',
      ],
      [
        12,
        'Incorpórate de lado y despacio. Bien hecho.',
        'Incorpora’t de costat i a poc a poc. Ben fet.',
        'Roll to one side and get up slowly. Nicely done.',
      ],
    ],
  }),
  meditation({
    slug: 'tense-release',
    posture: 'supine',
    minutes: [5, 10],
    name: ['Tensar y Soltar', 'Tensar i Deixar Anar', 'Tense and Release'],
    summary: [
      'Aprieta un poco para notar qué es soltar.',
      'Prem una mica per notar què és deixar anar.',
      'Squeeze a little to notice what letting go is.',
    ],
    about: [
      'Activas un grupo muscular cuatro segundos y lo sueltas al exhalar. Aprieta a medias y sáltate cualquier zona que te moleste.',
      'Actives un grup muscular quatre segons i el deixes anar en exhalar. Prem a mitges i salta’t qualsevol zona que et molesti.',
      'You tense one muscle group for four seconds and release it as you exhale. Squeeze halfway and skip any area that bothers you.',
    ],
    intro: [
      [
        14,
        'Túmbate o siéntate con la espalda apoyada.',
        'Estira’t o seu amb l’esquena recolzada.',
        'Lie down or sit with your back supported.',
      ],
      [
        13,
        'Vamos a apretar al cincuenta por ciento. Esto no es un concurso.',
        'Premerem al cinquanta per cent. Això no és un concurs.',
        'We will squeeze at fifty percent. This is not a contest.',
      ],
      [
        13,
        'Si una zona te molesta, sáltatela y descansa.',
        'Si una zona et molesta, salta-te-la i descansa.',
        'If an area bothers you, skip it and rest.',
      ],
    ],
    core: [
      {
        min: 40,
        say: [
          'Cierra los puños: uno, dos, tres, cuatro. Exhala y suelta de golpe.',
          'Tanca els punys: un, dos, tres, quatre. Exhala i deixa anar de cop.',
          'Make fists: one, two, three, four. Exhale and let go all at once.',
        ],
        remind: [
          [
            'Otra vez los puños. Cuatro segundos y fuera.',
            'Un altre cop els punys. Quatre segons i fora.',
            'Fists again. Four seconds and off.',
          ],
          [
            'Quédate con la diferencia entre antes y ahora.',
            'Queda’t amb la diferència entre abans i ara.',
            'Stay with the difference between before and now.',
          ],
        ],
      },
      {
        min: 40,
        say: [
          'Sube los hombros hacia las orejas. Aguanta cuatro. Exhala y déjalos caer.',
          'Puja les espatlles cap a les orelles. Aguanta quatre. Exhala i deixa-les caure.',
          'Lift your shoulders to your ears. Hold for four. Exhale and drop them.',
        ],
        remind: [
          [
            'Repite, un poco más suave.',
            'Repeteix, una mica més suau.',
            'Again, a little softer.',
          ],
          [
            'Nota el peso de los brazos.',
            'Nota el pes dels braços.',
            'Notice the weight of your arms.',
          ],
        ],
      },
      {
        min: 40,
        say: [
          'Activa el abdomen como si fueras a toser. Cuatro segundos. Suelta y respira.',
          'Activa l’abdomen com si anessis a tossir. Quatre segons. Deixa anar i respira.',
          'Brace your belly as if about to cough. Four seconds. Release and breathe.',
        ],
        remind: [
          [
            'Una más. Luego deja la barriga en paz.',
            'Una més. Després deixa la panxa en pau.',
            'One more. Then leave your belly alone.',
          ],
        ],
      },
      {
        min: 40,
        say: [
          'Aprieta muslos y glúteos, sin levantar las piernas. Cuatro segundos y suelta.',
          'Prem cuixes i glutis, sense aixecar les cames. Quatre segons i deixa anar.',
          'Squeeze thighs and glutes without lifting your legs. Four seconds and release.',
        ],
        remind: [
          [
            'Otra vez, y deja que las piernas se abran solas.',
            'Un altre cop, i deixa que les cames s’obrin soles.',
            'Again, and let your legs fall open.',
          ],
        ],
      },
      {
        min: 40,
        say: [
          'Arruga toda la cara. Sí, feo. Cuatro segundos. Exhala y alísala.',
          'Arruga tota la cara. Sí, lleig. Quatre segons. Exhala i allisa-la.',
          'Scrunch your whole face. Yes, ugly. Four seconds. Exhale and smooth it out.',
        ],
        remind: [
          [
            'Una última, y separa los dientes.',
            'Una última, i separa les dents.',
            'One last time, then part your teeth.',
          ],
          [
            'Quédate un rato sin apretar nada.',
            'Queda’t una estona sense prémer res.',
            'Stay a while without squeezing anything.',
          ],
        ],
      },
    ],
    outro: [
      [
        12,
        'Repasa el cuerpo entero, sin apretar.',
        'Repassa tot el cos, sense prémer.',
        'Go over your whole body, no squeezing.',
      ],
      [
        12,
        'Mueve dedos, muñecas y tobillos.',
        'Mou dits, canells i turmells.',
        'Move your fingers, wrists and ankles.',
      ],
      [
        12,
        'Vuelve despacio. Ya sabes cómo se siente soltar.',
        'Torna a poc a poc. Ja saps com se sent deixar anar.',
        'Come back slowly. Now you know what letting go feels like.',
      ],
    ],
  }),
  meditation({
    slug: 'wolf-mind',
    posture: 'lotus',
    minutes: [3, 5, 10, 15, 20],
    name: ['Mente de Lobo', 'Ment de Llop', 'Wolf Mind'],
    summary: [
      'Entrena la atención con el aire como ancla.',
      'Entrena l’atenció amb l’aire com a àncora.',
      'Train your attention with your breath as anchor.',
    ],
    about: [
      'Sigues la respiración y, cuando te vas, vuelves. Cada vuelta es una repetición bien hecha, igual que en el gimnasio.',
      'Segueixes la respiració i, quan te’n vas, tornes. Cada tornada és una repetició ben feta, igual que al gimnàs.',
      'You follow your breath and, when you drift, you come back. Every return is one good rep, just like at the gym.',
    ],
    intro: [
      [
        14,
        'Siéntate con la espalda larga, sin ponerte tieso.',
        'Seu amb l’esquena llarga, sense encarcarar-te.',
        'Sit tall, without going stiff.',
      ],
      [
        13,
        'No intentes dejar la mente en blanco. No eres una pared.',
        'No intentis deixar la ment en blanc. No ets una paret.',
        'Do not try to empty your mind. You are not a wall.',
      ],
      [
        13,
        'Solo vamos a volver, una y otra vez.',
        'Només tornarem, una vegada i una altra.',
        'We are only going to come back, again and again.',
      ],
    ],
    core: [
      {
        min: 30,
        say: [
          'Elige dónde notas mejor el aire: la nariz, el pecho o la barriga. Quédate ahí.',
          'Tria on notes millor l’aire: el nas, el pit o la panxa. Queda-t’hi.',
          'Choose where you feel your breath best: nose, chest or belly. Stay there.',
        ],
        remind: [
          [
            'Sigue una inhalación entera, de principio a fin.',
            'Segueix una inhalació sencera, de principi a fi.',
            'Follow one whole inhale, start to finish.',
          ],
          [
            'Ahora una exhalación entera.',
            'Ara una exhalació sencera.',
            'Now one whole exhale.',
          ],
        ],
      },
      {
        weight: 2,
        min: 40,
        say: [
          'Te vas a distraer. Cuando lo notes, suéltalo y vuelve al aire. Eso es una repetición.',
          'Et distrauràs. Quan ho notis, deixa-ho i torna a l’aire. Això és una repetició.',
          'You will get distracted. When you notice, let it go and return to your breath. That is one rep.',
        ],
        remind: [
          [
            '¿Dónde estabas? No importa. Vuelve.',
            'On eres? Tant és. Torna.',
            'Where were you? Never mind. Come back.',
          ],
          [
            'Si te has ido veinte veces, llevas veinte repeticiones.',
            'Si te n’has anat vint vegades, portes vint repeticions.',
            'If you have drifted twenty times, that is twenty reps.',
          ],
          [
            'Sin enfadarte. Solo aire.',
            'Sense enfadar-te. Només aire.',
            'No getting annoyed. Just breath.',
          ],
          [
            'Una respiración cada vez.',
            'Una respiració cada vegada.',
            'One breath at a time.',
          ],
        ],
      },
      {
        min: 25,
        say: [
          'Abre un poco el foco: el aire, el cuerpo sentado, los sonidos alrededor.',
          'Obre una mica el focus: l’aire, el cos assegut, els sons del voltant.',
          'Widen your focus a little: your breath, your body sitting, the sounds around you.',
        ],
        remind: [
          [
            'El aire sigue ahí, en el centro.',
            'L’aire continua allà, al centre.',
            'Your breath is still there, in the middle.',
          ],
          [
            'Nada que hacer. Solo estar atento.',
            'Res a fer. Només estar atent.',
            'Nothing to do. Just stay alert.',
          ],
        ],
      },
    ],
    outro: [
      [
        12,
        'Haz una respiración más grande.',
        'Fes una respiració més gran.',
        'Take one bigger breath.',
      ],
      [
        12,
        'Nota las manos y los pies.',
        'Nota les mans i els peus.',
        'Notice your hands and feet.',
      ],
      [
        11,
        'Abre los ojos. Buen entrenamiento.',
        'Obre els ulls. Bon entrenament.',
        'Open your eyes. Good training.',
      ],
    ],
  }),
  meditation({
    slug: 'tundra-clouds',
    posture: 'lotus',
    minutes: [5, 10, 15],
    name: ['Nubes en la Tundra', 'Núvols a la Tundra', 'Tundra Clouds'],
    summary: [
      'Mira pasar los pensamientos sin subirte.',
      'Mira passar els pensaments sense pujar-hi.',
      'Watch thoughts go by without hopping on.',
    ],
    about: [
      'Cuando algo te da vueltas, le pones una etiqueta y lo dejas pasar. No hace falta discutir con lo que piensas.',
      'Quan alguna cosa et dona voltes, li poses una etiqueta i la deixes passar. No cal discutir amb el que penses.',
      'When something keeps circling, you label it and let it pass. No need to argue with what you think.',
    ],
    intro: [
      [
        14,
        'Siéntate cómodo. Tres respiraciones a tu ritmo.',
        'Seu amb comoditat. Tres respiracions al teu ritme.',
        'Sit comfortably. Three breaths at your own pace.',
      ],
      [
        13,
        'Imagina un cielo enorme y frío. Los pensamientos son nubes.',
        'Imagina un cel enorme i fred. Els pensaments són núvols.',
        'Picture a huge, cold sky. Your thoughts are clouds.',
      ],
      [
        13,
        'Tú eres el que mira desde abajo. No tienes que empujarlas.',
        'Tu mires des de baix. No cal que els empenyis.',
        'You are watching from below. You do not have to push them.',
      ],
    ],
    core: [
      {
        min: 40,
        say: [
          'Espera al próximo pensamiento, como quien vigila un camino.',
          'Espera el pensament següent, com qui vigila un camí.',
          'Wait for the next thought, like watching a trail.',
        ],
        remind: [
          [
            'Ahí va uno. Deja que cruce.',
            'Allà en va un. Deixa que creui.',
            'There goes one. Let it cross.',
          ],
          [
            'Si no llega ninguno, disfruta del cielo.',
            'Si no n’arriba cap, gaudeix del cel.',
            'If none shows up, enjoy the sky.',
          ],
        ],
      },
      {
        weight: 1.6,
        min: 60,
        say: [
          'Ponle una etiqueta corta: planificando, dándole vueltas, anticipando. Y vuelve a mirar.',
          'Posa-li una etiqueta curta: planificant, donant-hi voltes, anticipant. I torna a mirar.',
          'Give it a short label: planning, going in circles, anticipating. Then look again.',
        ],
        remind: [
          [
            'Una palabra basta. Sin explicación.',
            'Amb una paraula n’hi ha prou. Sense explicació.',
            'One word is enough. No explanation.',
          ],
          [
            '¿Te has subido a la nube? Bájate cuando te des cuenta.',
            'Has pujat al núvol? Baixa quan te n’adonis.',
            'Climbed onto the cloud? Hop off when you notice.',
          ],
          [
            'El mismo pensamiento otra vez: la misma etiqueta otra vez.',
            'El mateix pensament un altre cop: la mateixa etiqueta un altre cop.',
            'Same thought again: same label again.',
          ],
        ],
      },
      {
        min: 40,
        say: [
          'Suelta las etiquetas. Queda el cielo, y tú mirando.',
          'Deixa anar les etiquetes. Queda el cel, i tu mirant.',
          'Drop the labels. There is just the sky, and you watching.',
        ],
        remind: [
          [
            'Lo que venga, que venga. Lo que se vaya, que se vaya.',
            'El que vingui, que vingui. El que se’n vagi, que se’n vagi.',
            'Whatever comes, comes. Whatever goes, goes.',
          ],
        ],
      },
    ],
    outro: [
      [
        12,
        'Vuelve al peso del cuerpo.',
        'Torna al pes del cos.',
        'Come back to the weight of your body.',
      ],
      [
        12,
        'Una respiración más honda.',
        'Una respiració més fonda.',
        'One deeper breath.',
      ],
      [
        12,
        'Abre los ojos. Pensar algo no te obliga a seguirlo.',
        'Obre els ulls. Pensar una cosa no t’obliga a seguir-la.',
        'Open your eyes. Thinking something does not mean you have to follow it.',
      ],
    ],
  }),
  meditation({
    slug: 'deep-rest',
    posture: 'supine',
    minutes: [10, 15, 20],
    name: ['Descanso Profundo', 'Descans Profund', 'Deep Rest'],
    summary: [
      'Parar de verdad sin echarte a dormir.',
      'Parar de debò sense posar-te a dormir.',
      'Really stop without going to sleep.',
    ],
    about: [
      'Tumbado, llevas la atención de un punto a otro del cuerpo mientras lo notas cada vez más pesado. Para mitad del día. Si te duermes, tampoco pasa nada.',
      'Amb el cos estirat, portes l’atenció d’un punt a un altre mentre el notes cada cop més pesat. Per a mig dia. Si t’adorms, tampoc no passa res.',
      'Lying down, you move your attention from point to point while your body feels heavier. For the middle of the day. If you doze off, no harm done.',
    ],
    intro: [
      [
        16,
        'Túmbate boca arriba. Una manta si hace frío, algo bajo las rodillas si te va mejor.',
        'Estira’t panxa enlaire. Una manta si fa fred, alguna cosa sota els genolls si et va millor.',
        'Lie on your back. A blanket if it is cold, something under your knees if that helps.',
      ],
      [
        15,
        'Durante un rato no hay nada que resolver.',
        'Durant una estona no hi ha res a resoldre.',
        'For a while there is nothing to solve.',
      ],
      [
        15,
        'Exhala largo tres veces y deja que el aire vuelva solo.',
        'Exhala llarg tres vegades i deixa que l’aire torni sol.',
        'Three long exhales, and let the air come back on its own.',
      ],
    ],
    core: [
      {
        weight: 1.2,
        min: 80,
        say: [
          'Lleva la atención a la mano derecha: pulgar, índice, medio, anular, meñique. Palma, muñeca, codo, hombro.',
          'Porta l’atenció a la mà dreta: polze, índex, mig, anular, petit. Palmell, canell, colze, espatlla.',
          'Bring your attention to your right hand: thumb, index, middle, ring, little finger. Palm, wrist, elbow, shoulder.',
        ],
        remind: [
          [
            'Costado derecho, cadera, rodilla, tobillo, dedos del pie.',
            'Costat dret, maluc, genoll, turmell, dits del peu.',
            'Right side, hip, knee, ankle, toes.',
          ],
          [
            'Solo pasar por cada punto. Sin detenerte.',
            'Només passar per cada punt. Sense aturar-te.',
            'Just pass through each point. No stopping.',
          ],
        ],
      },
      {
        weight: 1.2,
        min: 80,
        say: [
          'Ahora la mano izquierda: pulgar, índice, medio, anular, meñique. Palma, muñeca, codo, hombro.',
          'Ara la mà esquerra: polze, índex, mig, anular, petit. Palmell, canell, colze, espatlla.',
          'Now your left hand: thumb, index, middle, ring, little finger. Palm, wrist, elbow, shoulder.',
        ],
        remind: [
          [
            'Costado izquierdo, cadera, rodilla, tobillo, dedos del pie.',
            'Costat esquerre, maluc, genoll, turmell, dits del peu.',
            'Left side, hip, knee, ankle, toes.',
          ],
          [
            'Si te pierdes, entra otra vez por cualquier sitio.',
            'Si et perds, torna a entrar per qualsevol lloc.',
            'If you get lost, jump back in anywhere.',
          ],
        ],
      },
      {
        weight: 1.4,
        min: 90,
        say: [
          'Nota el cuerpo pesado. Las piernas se hunden, la espalda se hunde, la cabeza se hunde.',
          'Nota el cos pesat. Les cames s’enfonsen, l’esquena s’enfonsa, el cap s’enfonsa.',
          'Feel your body get heavy. Legs sinking, back sinking, head sinking.',
        ],
        remind: [
          [
            'Un poco más pesado con cada exhalación.',
            'Una mica més pesat amb cada exhalació.',
            'A little heavier with each exhale.',
          ],
          [
            'El suelo aguanta. Lleva años haciéndolo.',
            'El terra aguanta. Fa anys que ho fa.',
            'The floor can take it. It has been at this for years.',
          ],
        ],
      },
      {
        weight: 1.6,
        min: 90,
        say: [
          'Quédate en ese descanso. La respiración va sola.',
          'Queda’t en aquest descans. La respiració va sola.',
          'Stay in that rest. Your breath runs on its own.',
        ],
        remind: [
          [
            'Sigues aquí. Eso es todo.',
            'Continues aquí. Això és tot.',
            'You are still here. That is all.',
          ],
          [
            'Nada que hacer, nada que arreglar.',
            'Res a fer, res a arreglar.',
            'Nothing to do, nothing to fix.',
          ],
          [
            'Exhala un poco más largo.',
            'Exhala una mica més llarg.',
            'Exhale a little longer.',
          ],
        ],
      },
    ],
    outro: [
      [
        13,
        'Vuelve a oír los sonidos de la habitación.',
        'Torna a sentir els sons de l’habitació.',
        'Hear the sounds of the room again.',
      ],
      [
        13,
        'Mueve dedos, muñecas y tobillos.',
        'Mou dits, canells i turmells.',
        'Move your fingers, wrists and ankles.',
      ],
      [
        14,
        'Gira de lado y levántate cuando quieras. Sin saltos.',
        'Gira’t de costat i aixeca’t quan vulguis. Sense salts.',
        'Roll onto your side and get up when you like. No jumping.',
      ],
    ],
  }),
  meditation({
    slug: 'pre-action',
    posture: 'lotus',
    minutes: [3, 5, 8],
    name: ['Instinto Pre-Acción', 'Instint Pre-Acció', 'Pre-Action Instinct'],
    summary: [
      'Repasa mentalmente lo que vas a hacer.',
      'Repassa mentalment el que faràs.',
      'Run through what you are about to do.',
    ],
    about: [
      'Antes de entrenar o competir, imaginas tu técnica, tu ritmo y qué harás si algo se tuerce. Complementa el calentamiento, no lo sustituye.',
      'Abans d’entrenar o competir, imagines la teva tècnica, el teu ritme i què faràs si alguna cosa es torça. Complementa l’escalfament, no el substitueix.',
      'Before training or competing, you picture your technique, your pace and what you will do if something goes sideways. It adds to your warm-up, it does not replace it.',
    ],
    intro: [
      [
        15,
        'De pie o sentado, como te salga. Dos respiraciones tranquilas.',
        'Dret o assegut, com et surti. Dues respiracions tranquil·les.',
        'Standing or sitting, whatever feels right. Two calm breaths.',
      ],
      [
        15,
        'Elige una sola cosa que vayas a hacer hoy. La vamos a ver por dentro.',
        'Tria una sola cosa que faràs avui. La veurem per dins.',
        'Pick one thing you will do today. We are going to see it from the inside.',
      ],
    ],
    core: [
      {
        min: 30,
        say: [
          'Mira el lugar: la luz, el suelo, los sonidos. Estás ahí, con tus propios ojos.',
          'Mira el lloc: la llum, el terra, els sons. Ets allà, amb els teus propis ulls.',
          'See the place: the light, the ground, the sounds. You are there, through your own eyes.',
        ],
        remind: [
          [
            'Añade un detalle más. Qué notas en las manos.',
            'Afegeix un detall més. Què notes a les mans.',
            'Add one more detail. What your hands feel.',
          ],
        ],
      },
      {
        weight: 1.5,
        min: 35,
        say: [
          'Haz el gesto en tu cabeza, a velocidad real. Fluido, sin prisa.',
          'Fes el gest al teu cap, a velocitat real. Fluid, sense pressa.',
          'Do the movement in your head, at real speed. Smooth, no rush.',
        ],
        remind: [
          [
            'Otra vez. Fíjate en cómo empieza.',
            'Un altre cop. Fixa’t en com comença.',
            'Again. Notice how it starts.',
          ],
          [
            'Otra. Ahora, en cómo termina.',
            'Una altra. Ara, en com acaba.',
            'Once more. Now, how it ends.',
          ],
        ],
      },
      {
        min: 30,
        say: [
          'Ahora se complica: cansancio, un fallo. Mírate respirar, ajustar y seguir.',
          'Ara es complica: cansament, un error. Mira’t respirar, ajustar i continuar.',
          'Now it gets harder: fatigue, a mistake. Watch yourself breathe, adjust and carry on.',
        ],
        remind: [
          [
            'Elige una palabra para ese momento. Quédatela.',
            'Tria una paraula per a aquest moment. Queda-te-la.',
            'Choose a word for that moment. Keep it.',
          ],
        ],
      },
    ],
    outro: [
      [
        12,
        'Vuelve aquí. Nota los pies.',
        'Torna aquí. Nota els peus.',
        'Come back here. Notice your feet.',
      ],
      [
        12,
        'Una exhalación larga.',
        'Una exhalació llarga.',
        'One long exhale.',
      ],
      [
        11,
        'Ya lo has hecho una vez. Ahora, a calentar.',
        'Ja ho has fet una vegada. Ara, a escalfar.',
        'You have already done it once. Now go warm up.',
      ],
    ],
  }),
]
