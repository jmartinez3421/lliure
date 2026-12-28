import type { SessionPhase } from '../../domain/sports/types'

type Trio = { es: string; ca: string; en: string }
type LabelBlock = {
  label: Trio
  note: Trio
  phase: SessionPhase
  /** Clip que hace Floki: el de un ejercicio parecido o uno de `blocks.ts`. */
  demo: string
}

/**
 * Bloques genéricos sin ficha en la biblioteca, compartidos por las rutinas.
 * Antes de añadir uno, comprueba que no exista ya como ejercicio: un ejercicio
 * se muestra con su animación y cuenta en el historial; un bloque, no.
 */
export const LABELS = {
  raise: {
    label: {
      es: 'Raise (remo, bici, cuerda o desplazamientos)',
      ca: 'Raise (remo, bici, corda o desplaçaments)',
      en: 'Raise (row, bike, rope or locomotion)',
    },
    note: {
      es: 'Sube la temperatura y el pulso con actividad general suave.',
      ca: 'Apuja la temperatura i el pols amb activitat general suau.',
      en: 'Raise temperature and pulse with easy general activity.',
    },
    phase: 'raise',
    demo: 'easy-jog',
  },
  warmUp: {
    label: {
      es: 'Raise: subir pulsaciones',
      ca: 'Raise: pujar pulsacions',
      en: 'Raise: get the heart rate up',
    },
    note: {
      es: 'Trota en el sitio, salta suave a la comba o muévete en todas direcciones, de menos a más.',
      ca: 'Trota al lloc, salta suau a la corda o mou-te en totes direccions, de menys a més.',
      en: 'Jog on the spot, skip gently or move in every direction, building up gradually.',
    },
    phase: 'raise',
    demo: 'easy-jog',
  },
  easyRun: {
    label: {
      es: 'Carrera general suave',
      ca: 'Carrera general suau',
      en: 'Easy general running',
    },
    note: {
      es: 'Sube pulsaciones de forma progresiva.',
      ca: 'Puja pulsacions de manera progressiva.',
      en: 'Raise the heart rate gradually.',
    },
    phase: 'raise',
    demo: 'easy-jog',
  },
  easyWalk: {
    label: {
      es: 'Caminata suave',
      ca: 'Caminada suau',
      en: 'Easy walk',
    },
    note: {
      es: 'Camina a ritmo cómodo y acaba un poco más rápido.',
      ca: 'Camina a ritme còmode i acaba una mica més ràpid.',
      en: 'Walk at a comfortable pace and finish slightly faster.',
    },
    phase: 'raise',
    demo: 'easy-walk',
  },
  shadowboxing: {
    label: {
      es: 'Desplazamientos y shadowboxing',
      ca: 'Desplaçaments i shadowboxing',
      en: 'Locomotion and shadowboxing',
    },
    note: {
      es: 'Muévete y lanza golpes suaves al aire para activar patrones de combate.',
      ca: 'Mou-te i llança cops suaus a l’aire per activar patrons de combat.',
      en: 'Move and throw easy air strikes to activate combat patterns.',
    },
    phase: 'raise',
    demo: 'shadow-kick-progression',
  },
  pogoPivots: {
    label: {
      es: 'Pogo suave y pivotes',
      ca: 'Pogo suau i pivots',
      en: 'Light pogo and pivots',
    },
    note: {
      es: 'Saltos pequeños y giros de pie para tobillo y cadera.',
      ca: 'Salts petits i girs de peu per a turmell i maluc.',
      en: 'Small hops and foot pivots for ankle and hip.',
    },
    phase: 'raise',
    demo: 'pogo-hop-low',
  },
  legSwings: {
    label: {
      es: 'Leg swings controlados',
      ca: 'Leg swings controlats',
      en: 'Controlled leg swings',
    },
    note: {
      es: 'Balancea la pierna adelante y atrás, con control y sin rebotar.',
      ca: 'Balanceja la cama endavant i enrere, amb control i sense rebotar.',
      en: 'Swing the leg forwards and backwards, controlled and without bouncing.',
    },
    phase: 'mobilise',
    demo: 'hip-cars',
  },
  sprawls: {
    label: {
      es: 'Sprawls / cambios de nivel (si corresponde)',
      ca: 'Sprawls / canvis de nivell (si escau)',
      en: 'Sprawls / level changes (if applicable)',
    },
    note: {
      es: 'Cambios de nivel y sprawls progresivos si la sesión lo pide.',
      ca: 'Canvis de nivell i sprawls progressius si la sessió ho requereix.',
      en: 'Level changes and progressive sprawls if the session requires it.',
    },
    phase: 'potentiate',
    demo: 'snap-down-to-stick',
  },
  gobletSquat: {
    label: {
      es: 'Goblet squat pausada ligera',
      ca: 'Goblet squat pausat lleuger',
      en: 'Light paused goblet squat',
    },
    note: {
      es: 'Sentadilla ligera con pausa abajo para calentar el patrón.',
      ca: 'Esquat lleuger amb pausa a baix per escalfar el patró.',
      en: 'Light squat with a pause at the bottom to warm up the pattern.',
    },
    phase: 'potentiate',
    demo: 'deep-squat-pry',
  },
  approachSets: {
    label: {
      es: 'Dos series específicas de aproximación',
      ca: 'Dues sèries específiques d’aproximació',
      en: 'Two specific ramp-up sets',
    },
    note: {
      es: 'Series de aproximación del gesto principal, subiendo la carga.',
      ca: 'Sèries d’aproximació del gest principal, pujant càrrega.',
      en: 'Ramp-up sets of the main movement, increasing load.',
    },
    phase: 'potentiate',
    demo: 'deep-squat-pry',
  },
  specificRampUp: {
    label: {
      es: 'Potentiate: aproximación específica',
      ca: 'Potentiate: aproximació específica',
      en: 'Potentiate: specific ramp-up',
    },
    note: {
      es: 'Haz el gesto de tu deporte, de suave a casi ritmo de sesión.',
      ca: 'Fes el gest del teu esport, de suau a gairebé ritme de sessió.',
      en: 'Rehearse your sport’s movement, from easy to near session pace.',
    },
    phase: 'potentiate',
    demo: 'easy-jog',
  },
  foamRoll: {
    label: {
      es: 'Foam rolling opcional',
      ca: 'Foam rolling opcional',
      en: 'Optional foam rolling',
    },
    note: {
      es: 'Rulo en la pantorrilla con presión tolerable. Si no tienes, sáltalo.',
      ca: 'Rul·lo al bessó amb pressió tolerable. Si no en tens, salta’l.',
      en: 'Roll the calf with tolerable pressure. Skip it if you have no roller.',
    },
    phase: 'mobilise',
    demo: 'straight-knee-calf-mobilization',
  },
  kneeForwardSplitSquat: {
    label: {
      es: 'Split squat con avance de rodilla',
      ca: 'Split squat amb avanç de genoll',
      en: 'Split squat with knee forward',
    },
    note: {
      es: 'En zancada, lleva la rodilla por delante del pie sin levantar el talón.',
      ca: 'En gambada, porta el genoll per davant del peu sense aixecar el taló.',
      en: 'In a split stance, drive the knee past the foot keeping the heel down.',
    },
    phase: 'main',
    demo: 'split-squat-isometric',
  },
  deepSplitSquat: {
    label: {
      es: 'Split squat profundo',
      ca: 'Split squat profund',
      en: 'Deep split squat',
    },
    note: {
      es: 'Zancada larga y profunda, hasta donde controles la cadera.',
      ca: 'Gambada llarga i profunda, fins on controlis el maluc.',
      en: 'Long, deep split squat, as low as you can control the hip.',
    },
    phase: 'main',
    demo: 'split-squat-isometric',
  },
  bandHinge: {
    label: {
      es: 'Bisagra de cadera',
      ca: 'Frontissa de maluc',
      en: 'Hip hinge',
    },
    note: {
      es: 'Lleva la cadera atrás con la espalda larga. Con una banda notarás mejor el patrón.',
      ca: 'Porta el maluc enrere amb l’esquena llarga. Amb una banda notaràs millor el patró.',
      en: 'Push the hips back with a long spine. A band helps you feel the pattern.',
    },
    phase: 'main',
    demo: 'hamstring-hinge-stretch',
  },
  frontRackStretch: {
    label: {
      es: 'Front-rack stretch suave',
      ca: 'Front-rack stretch suau',
      en: 'Gentle front-rack stretch',
    },
    note: {
      es: 'Estiramiento suave de muñeca y hombro en posición de front rack.',
      ca: 'Estirament suau de canell i espatlla en posició de front rack.',
      en: 'Gentle wrist and shoulder stretch in the front-rack position.',
    },
    phase: 'cooldown',
    demo: 'wrist-flexor-stretch',
  },
  walkOrBike: {
    label: {
      es: 'Caminata o bici suave',
      ca: 'Caminada o bici suau',
      en: 'Walk or easy bike',
    },
    note: {
      es: 'Movimiento suave para bajar pulsaciones.',
      ca: 'Moviment suau per baixar pulsacions.',
      en: 'Gentle movement to bring the pulse down.',
    },
    phase: 'recovery',
    demo: 'easy-walk',
  },
  sideChildsPose: {
    label: {
      es: 'Child’s pose lateral',
      ca: 'Child’s pose lateral',
      en: 'Side child’s pose',
    },
    note: {
      es: 'Postura del niño desplazada a un lado para estirar el costado y el dorsal.',
      ca: 'Postura del nen desplaçada a un costat per estirar el costat i el dorsal.',
      en: 'Child’s pose shifted to one side to stretch the flank and lats.',
    },
    phase: 'cooldown',
    demo: 'side-childs-pose',
  },
  ninetyNinetyHold: {
    label: {
      es: 'Sostén 90/90',
      ca: 'Sosteniment 90/90',
      en: '90/90 hold',
    },
    note: {
      es: 'Mantén la posición 90/90 relajada, sin forzar.',
      ca: 'Mantén la posició 90/90 de manera relaxada, sense forçar.',
      en: 'Hold the 90/90 position relaxed, without forcing.',
    },
    phase: 'recovery',
    demo: 'ninety-ninety-hold',
  },
  supineTwist: {
    label: {
      es: 'Supine twist cómodo',
      ca: 'Supine twist còmode',
      en: 'Comfortable supine twist',
    },
    note: {
      es: 'Tumbado, deja caer las rodillas a un lado con un giro suave y respira.',
      ca: 'Estirat, deixa caure els genolls a un costat amb un gir suau i respira.',
      en: 'Lying down, let the knees fall to one side in a gentle twist and breathe.',
    },
    phase: 'recovery',
    demo: 'supine-twist-hold',
  },
  chinToChest: {
    label: {
      es: 'Respiración y barbilla al pecho',
      ca: 'Respiració i barbeta al pit',
      en: 'Breathing and chin to chest',
    },
    note: {
      es: 'Respira despacio y baja la barbilla al pecho con suavidad para relajar la nuca.',
      ca: 'Respira a poc a poc i baixa la barbeta al pit amb suavitat per relaxar el clatell.',
      en: 'Breathe slowly and bring the chin to the chest gently to relax the neck.',
    },
    phase: 'mobilise',
    demo: 'chin-tuck',
  },
  chairExtension: {
    label: {
      es: 'Extensión torácica en la silla',
      ca: 'Extensió toràcica a la cadira',
      en: 'Thoracic extension on the chair',
    },
    note: {
      es: 'Con las manos en la nuca, extiende la espalda alta sobre el respaldo sin arquear la lumbar.',
      ca: 'Amb les mans al clatell, estén l’esquena alta sobre el respatller sense arquejar la lumbar.',
      en: 'With hands behind the head, extend the upper back over the chair without arching the low back.',
    },
    phase: 'mobilise',
    demo: 'seated-thoracic-rotation',
  },
} satisfies Record<string, LabelBlock>
