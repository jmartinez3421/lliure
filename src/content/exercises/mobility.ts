import type {
  MobilityRole,
  MobilityTag,
  MobilityTarget,
  Posture,
} from '../../domain/exercise/mobility'
import type { LocalizedText } from '../../domain/shared/localized'

const tag = (
  role: MobilityRole,
  posture: Posture,
  targets: MobilityTarget[],
  contractRelax?: LocalizedText,
): MobilityTag => ({
  role,
  posture,
  targets,
  ...(contractRelax && { contractRelax }),
})

/** «Empuja suave contra …»: 5 s de fuerza ligera, soltar y entrar un poco más. */
const contractRelax = (es: string, ca: string, en: string): LocalizedText => ({
  es: `${es} 5 s con poca fuerza, suelta y entra un poco más. Repite 3 veces.`,
  ca: `${ca} 5 s amb poca força, deixa anar i entra una mica més. Repeteix 3 vegades.`,
  en: `${en} for 5 s with light effort, release and ease in a bit more. Repeat 3 times.`,
})

/**
 * Los ejercicios que pueden entrar en «Movilidad» y «Estiramientos de hoy». Lo
 * que no está aquí (cargas, planchas, saltos) sigue en la biblioteca y en las
 * rutinas, pero la app no lo propone a diario.
 */
export const MOBILITY: Readonly<Record<string, MobilityTag>> = {
  // Entrar en movimiento.
  'hip-cars': tag('open', 'standing', ['hip-flexors', 'glutes']),
  'lateral-lunge-shift': tag('open', 'standing', ['adductors']),
  'deep-squat-pry': tag('open', 'standing', ['adductors', 'calves']),
  'adductor-rock-back': tag('open', 'kneeling', ['adductors']),
  'hip-90-90-switch': tag('open', 'seated', ['glutes', 'hip-flexors']),
  'dynamic-hamstring-sweep': tag('open', 'lying', ['hamstrings']),
  'segmental-roll-down': tag('open', 'standing', ['hamstrings', 'lower-back']),
  'knee-to-wall': tag('open', 'standing', ['calves']),
  'bent-knee-soleus-mobilization': tag('open', 'standing', ['calves']),
  'straight-knee-calf-mobilization': tag('open', 'standing', ['calves']),
  'ankle-circle': tag('open', 'seated', ['feet', 'calves']),
  'shoulder-car': tag('open', 'standing', ['shoulders']),
  'wall-slide': tag('open', 'standing', ['shoulders', 'lats']),
  'wall-angel': tag('open', 'standing', ['chest', 'shoulders']),
  'cat-camel': tag('open', 'kneeling', ['lower-back', 'upper-back']),
  'half-kneeling-thoracic-rotation': tag('open', 'kneeling', ['upper-back']),
  'quadruped-thoracic-rotation': tag('open', 'kneeling', ['upper-back']),
  'thoracic-rotation-quadruped': tag('open', 'kneeling', [
    'upper-back',
    'shoulders',
  ]),
  'seated-thoracic-rotation': tag('open', 'seated', ['upper-back']),
  'open-book': tag('open', 'lying', ['upper-back', 'chest']),
  'thoracic-windmill': tag('open', 'lying', ['upper-back', 'chest']),
  'foam-roller-thoracic': tag('open', 'lying', ['upper-back']),
  'cervical-rotation': tag('open', 'seated', ['neck']),
  'wrist-car': tag('open', 'seated', ['wrists']),
  'wrist-extension-rock': tag('open', 'kneeling', ['wrists']),
  'wrist-flexion-rock': tag('open', 'kneeling', ['wrists']),

  // Ganar rango.
  'couch-stretch': tag('stretch', 'kneeling', ['quads', 'hip-flexors']),
  'half-kneeling-hip-flexor-glute-squeeze': tag(
    'stretch',
    'kneeling',
    ['hip-flexors'],
    contractRelax(
      'Empuja la rodilla de atrás contra el suelo',
      'Empeny el genoll del darrere contra el terra',
      'Press the back knee into the floor',
    ),
  ),
  'lizard-stretch': tag('stretch', 'kneeling', ['hip-flexors', 'adductors']),
  'standing-quad-stretch': tag('stretch', 'standing', ['quads']),
  'pigeon-stretch': tag(
    'stretch',
    'kneeling',
    ['glutes'],
    contractRelax(
      'Empuja la espinilla de delante contra el suelo',
      'Empeny la canyella de davant contra el terra',
      'Press the front shin into the floor',
    ),
  ),
  'ninety-ninety-hold': tag(
    'stretch',
    'seated',
    ['glutes'],
    contractRelax(
      'Empuja la pierna de delante contra el suelo',
      'Empeny la cama de davant contra el terra',
      'Press the front leg into the floor',
    ),
  ),
  'piriformis-stretch': tag('stretch', 'lying', ['glutes']),
  'frog-stretch': tag(
    'stretch',
    'kneeling',
    ['adductors'],
    contractRelax(
      'Empuja las rodillas contra el suelo, como si quisieras juntarlas,',
      'Empeny els genolls contra el terra, com si els volguessis ajuntar,',
      'Press the knees into the floor, as if to bring them together,',
    ),
  ),
  'butterfly-stretch': tag(
    'stretch',
    'seated',
    ['adductors'],
    contractRelax(
      'Empuja las rodillas hacia arriba contra las manos',
      'Empeny els genolls amunt contra les mans',
      'Press the knees up into your hands',
    ),
  ),
  'adductor-sumo-stretch': tag('stretch', 'standing', ['adductors']),
  'seated-straddle-stretch': tag('stretch', 'seated', [
    'adductors',
    'hamstrings',
  ]),
  'assisted-deep-squat-hold': tag('stretch', 'standing', [
    'calves',
    'adductors',
  ]),
  'hamstring-hinge-stretch': tag('stretch', 'standing', ['hamstrings']),
  'half-split-stretch': tag(
    'stretch',
    'kneeling',
    ['hamstrings', 'calves'],
    contractRelax(
      'Clava el talón de delante en el suelo',
      'Clava el taló de davant a terra',
      'Dig the front heel into the floor',
    ),
  ),
  'supine-hamstring-stretch': tag(
    'stretch',
    'lying',
    ['hamstrings'],
    contractRelax(
      'Empuja la pierna contra las manos',
      'Empeny la cama contra les mans',
      'Press the leg into your hands',
    ),
  ),
  'gastrocnemius-stretch': tag(
    'stretch',
    'standing',
    ['calves'],
    contractRelax(
      'Empuja la punta del pie de atrás contra el suelo',
      'Empeny la punta del peu del darrere contra el terra',
      'Press the ball of the back foot into the floor',
    ),
  ),
  'soleus-stretch': tag('stretch', 'standing', ['calves']),
  'kneeling-toe-stretch': tag('stretch', 'kneeling', ['feet']),
  'wall-pec-stretch': tag(
    'stretch',
    'standing',
    ['chest'],
    contractRelax(
      'Empuja el antebrazo contra la pared',
      'Empeny l’avantbraç contra la paret',
      'Press the forearm into the wall',
    ),
  ),
  'wall-lat-stretch': tag('stretch', 'standing', ['lats', 'chest']),
  'puppy-stretch': tag('stretch', 'kneeling', ['lats', 'upper-back']),
  'side-childs-pose': tag('stretch', 'kneeling', ['lats', 'waist']),
  'cross-body-posterior-shoulder-stretch': tag('stretch', 'standing', [
    'shoulders',
  ]),
  'sleeper-stretch': tag('stretch', 'lying', ['shoulders']),
  'standing-side-bend-stretch': tag('stretch', 'standing', ['waist', 'lats']),
  'wall-thoracic-extension': tag('stretch', 'standing', ['upper-back']),
  'bench-thoracic-extension': tag('stretch', 'kneeling', [
    'upper-back',
    'lats',
  ]),
  'sphinx-stretch': tag('stretch', 'lying', ['lower-back', 'upper-back']),
  'supine-twist-hold': tag('stretch', 'lying', [
    'waist',
    'lower-back',
    'glutes',
  ]),
  'knees-to-chest-stretch': tag('stretch', 'lying', ['lower-back', 'glutes']),
  'levator-scapulae-stretch': tag('stretch', 'seated', ['neck']),
  'upper-trap-stretch': tag('stretch', 'seated', ['neck']),
  'wrist-flexor-stretch': tag('stretch', 'seated', ['wrists']),
  'wrist-extensor-stretch': tag('stretch', 'seated', ['wrists']),

  // Usar el rango que se acaba de ganar, sin carga.
  'cossack-squat': tag('active', 'standing', ['adductors', 'calves']),
  'hip-90-90-lift-off': tag('active', 'seated', ['glutes', 'hip-flexors']),
  'hip-airplane': tag('active', 'standing', ['glutes']),
  'ankle-dorsiflexion-isometric': tag('active', 'standing', ['calves']),
  'toe-yoga': tag('active', 'seated', ['feet']),
  'wall-slide-liftoff': tag('active', 'standing', ['shoulders', 'lats']),
  'serratus-wall-slide': tag('active', 'standing', ['shoulders', 'lats']),
  'chin-tuck': tag('active', 'seated', ['neck']),

  // Cerrar respirando.
  'breathing-360': tag('breathe', 'lying', []),
  'crocodile-breathing': tag('breathe', 'lying', []),
  'side-lying-breathing': tag('breathe', 'lying', []),
  '90-90-breathing': tag('breathe', 'lying', []),
}
