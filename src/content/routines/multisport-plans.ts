import { breaths, hold, reps } from '../exercises/defineExercise'
import { definePlan } from './definePlan'

const SAFE = {
  es: 'Detente si notas dolor agudo o creciente.',
  ca: 'Atura’t si notes dolor agut o creixent.',
  en: 'Stop if you feel sharp or worsening pain.',
}

/**
 * Planes universales (no dependen de deporte). Sirven de base para los perfiles
 * generales y como punto de partida editable.
 */
export const universalPlans = [
  definePlan({
    id: 'morning-brief',
    name: {
      es: 'Movilidad matinal breve',
      ca: 'Mobilitat matinal breu',
      en: 'Brief morning mobility',
    },
    summary: {
      es: 'Seis minutos para quitar la rigidez al empezar el día.',
      ca: 'Sis minuts per treure la rigidesa en començar el dia.',
      en: 'Six minutes to shake off stiffness at the start of the day.',
    },
    kind: 'morning',
    goal: 'general-mobility',
    level: 'beginner',
    regions: ['full-body', 'thoracic-spine', 'hip-adductors'],
    timing: ['morning'],
    estimatedMinutes: 6,
    items: [
      { ref: 'cat-cow', prescription: reps(1, 6, false, 0) },
      { ref: 'hip-90-90-switch', prescription: reps(1, 6, false, 0) },
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'ankle-dorsiflexion-rock', prescription: reps(1, 8, true, 0) },
      { ref: 'dead-bug-breathing', prescription: breaths(1, 5) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'full-body-reset',
    name: {
      es: 'Reset de cuerpo completo',
      ca: 'Reset de cos complet',
      en: 'Full-body reset',
    },
    summary: {
      es: 'Quince minutos de movilidad global y control postural.',
      ca: 'Quinze minuts de mobilitat global i control postural.',
      en: 'Fifteen minutes of global mobility and postural control.',
    },
    kind: 'recovery',
    goal: 'general-mobility',
    level: 'beginner',
    regions: ['full-body', 'thoracic-spine', 'shoulder-scapula'],
    timing: ['dedicated', 'post-workout'],
    estimatedMinutes: 15,
    items: [
      { ref: 'cat-cow', prescription: reps(2, 8, false, 10) },
      { ref: 'deep-squat-pry', prescription: hold(1, 40, false, 10) },
      { ref: 'quadruped-thoracic-rotation', prescription: reps(1, 6, true, 0) },
      { ref: 'wall-slide', prescription: reps(1, 8, false, 0) },
      { ref: 'dynamic-hamstring-sweep', prescription: reps(1, 8, true, 0) },
      { ref: 'glute-bridge-march', prescription: reps(1, 6, true, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'before-sleep',
    name: { es: 'Antes de dormir', ca: 'Abans de dormir', en: 'Before sleep' },
    summary: {
      es: 'Ocho minutos suaves, sin impacto ni carga, para cerrar el día.',
      ca: 'Vuit minuts suaus, sense impacte ni càrrega, per tancar el dia.',
      en: 'Eight gentle minutes with no impact or load to close the day.',
    },
    kind: 'night',
    goal: 'recovery',
    level: 'beginner',
    regions: ['full-body', 'thoracic-spine'],
    timing: ['night'],
    estimatedMinutes: 8,
    items: [
      { ref: 'assisted-deep-squat-hold', prescription: hold(1, 30, false, 0) },
      {
        ref: 'cross-body-posterior-shoulder-stretch',
        prescription: hold(1, 30, true, 0),
      },
      {
        ref: 'half-kneeling-hip-flexor-glute-squeeze',
        prescription: hold(1, 30, true, 0),
      },
      { ref: 'wall-thoracic-extension', prescription: hold(1, 30, false, 0) },
      { ref: 'dead-bug-breathing', prescription: breaths(1, 6) },
    ],
    safetyNotes: {
      es: 'Movilidad suave y respiración. No es un tratamiento del sueño.',
      ca: 'Mobilitat suau i respiració. No és un tractament de la son.',
      en: 'Gentle mobility and breathing. It is not a sleep treatment.',
    },
  }),

  definePlan({
    id: 'ramp-universal',
    name: { es: 'RAMP universal', ca: 'RAMP universal', en: 'Universal RAMP' },
    summary: {
      es: 'Calentamiento RAMP adaptable: activar, movilizar y potenciar.',
      ca: 'Escalfament RAMP adaptable: activar, mobilitzar i potenciar.',
      en: 'Adaptable RAMP warm-up: raise, activate, mobilise and potentiate.',
    },
    kind: 'pre-workout',
    goal: 'general-mobility',
    level: 'beginner',
    regions: ['full-body', 'ankle-foot', 'shoulder-scapula'],
    timing: ['pre-workout'],
    estimatedMinutes: 10,
    items: [
      {
        label: {
          es: 'Raise: subir pulsaciones',
          ca: 'Raise: pujar pulsacions',
          en: 'Raise: get the heart rate up',
        },
        note: {
          es: 'Muévete a ritmo suave.',
          ca: 'Mou-te a ritme suau.',
          en: 'Move at an easy pace.',
        },
        prescription: hold(1, 90, false, 0),
      },
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
      { ref: 'glute-bridge-march', prescription: reps(1, 8, true, 0) },
      { ref: 'band-pull-apart', prescription: reps(1, 12, false, 0) },
      { ref: 'deep-squat-pry', prescription: hold(1, 30, false, 0) },
      { ref: 'quadruped-thoracic-rotation', prescription: reps(1, 6, true, 0) },
      {
        label: {
          es: 'Potentiate: aproximación específica',
          ca: 'Potentiate: aproximació específica',
          en: 'Potentiate: specific ramp-up',
        },
        note: {
          es: 'Aumenta un poco el ritmo.',
          ca: 'Augmenta una mica el ritme.',
          en: 'Pick up the pace slightly.',
        },
        prescription: hold(1, 45, false, 0),
      },
      { ref: 'snap-down-to-stick', prescription: reps(2, 5, false, 20) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'travel-no-equipment',
    name: {
      es: 'Viaje sin material',
      ca: 'Viatge sense material',
      en: 'Travel with no equipment',
    },
    summary: {
      es: 'Diez minutos sin material para moverse en cualquier sitio.',
      ca: 'Deu minuts sense material per moure’t a qualsevol lloc.',
      en: 'Ten equipment-free minutes to move anywhere.',
    },
    kind: 'mobility',
    goal: 'general-mobility',
    level: 'beginner',
    regions: ['full-body', 'hip-adductors', 'thoracic-spine'],
    timing: ['dedicated'],
    equipment: ['none'],
    estimatedMinutes: 10,
    items: [
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
      { ref: 'ninety-ninety-hip-switch', prescription: reps(1, 8, false, 0) },
      { ref: 'open-book-rotation', prescription: reps(1, 6, true, 0) },
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 5, true, 0) },
      { ref: 'segmental-roll-down', prescription: reps(1, 6, false, 0) },
    ],
    safetyNotes: SAFE,
  }),
]

/**
 * Planes específicos por familia/deporte. Reutilizan ejercicios del catálogo;
 * no duplican lógica del motor ni secuencias propietarias de terceros.
 */
export const sportPlans = [
  definePlan({
    id: 'pre-running',
    name: { es: 'Pre-running', ca: 'Pre-running', en: 'Pre-running' },
    summary: {
      es: 'Preparación de tobillo, cadera y control unilateral antes de correr.',
      ca: 'Preparació de turmell, maluc i control unilateral abans de córrer.',
      en: 'Ankle, hip and single-leg prep before running.',
    },
    kind: 'pre-workout',
    goal: 'ankle-dorsiflexion',
    level: 'beginner',
    regions: ['ankle-foot', 'hip-adductors', 'knee'],
    timing: ['pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 10,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      {
        ref: 'bent-knee-soleus-mobilization',
        prescription: reps(1, 8, true, 0),
      },
      { ref: 'dynamic-hamstring-sweep', prescription: reps(1, 8, true, 0) },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 4, true, 0) },
      { ref: 'pogo-hop-low', prescription: reps(2, 10, false, 20) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'post-run',
    name: {
      es: 'Recuperación tras carrera',
      ca: 'Recuperació després de córrer',
      en: 'Post-run recovery',
    },
    summary: {
      es: 'Movilidad suave de tobillo, cadera e isquios tras correr.',
      ca: 'Mobilitat suau de turmell, maluc i isquiotibials després de córrer.',
      en: 'Gentle ankle, hip and hamstring mobility after running.',
    },
    kind: 'post-workout',
    goal: 'recovery',
    level: 'beginner',
    regions: ['ankle-foot', 'hip-adductors', 'knee'],
    timing: ['post-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'soleus-stretch', prescription: hold(1, 30, true, 0) },
      { ref: 'gastrocnemius-stretch', prescription: hold(1, 30, true, 0) },
      {
        ref: 'half-kneeling-hip-flexor-glute-squeeze',
        prescription: hold(1, 30, true, 0),
      },
      { ref: 'glute-bridge-march', prescription: reps(1, 8, true, 0) },
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-cycling',
    name: {
      es: 'Preparación para ciclismo',
      ca: 'Preparació per a ciclisme',
      en: 'Cycling preparation',
    },
    summary: {
      es: 'Movilidad de tórax, cuello y cadera para la postura en bici.',
      ca: 'Mobilitat de tòrax, coll i maluc per a la postura a la bici.',
      en: 'Thoracic, neck and hip mobility for bike posture.',
    },
    kind: 'pre-workout',
    goal: 'hip-rotation',
    level: 'beginner',
    regions: ['thoracic-spine', 'neck', 'hip-adductors'],
    timing: ['pre-workout'],
    estimatedMinutes: 10,
    items: [
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
      { ref: 'wall-thoracic-extension', prescription: hold(1, 30, false, 0) },
      { ref: 'quadruped-thoracic-rotation', prescription: reps(1, 6, true, 0) },
      { ref: 'neck-controlled-rotation', prescription: reps(1, 6, true, 0) },
      { ref: 'hip-cars', prescription: reps(1, 4, true, 0) },
    ],
    safetyNotes: {
      es: 'No se asume un acortamiento universal; ajusta según sensaciones.',
      ca: 'No s’assumeix un escurçament universal; ajusta segons sensacions.',
      en: 'No universal tightness is assumed; adjust to how you feel.',
    },
  }),

  definePlan({
    id: 'post-cycling',
    name: {
      es: 'Reset post-ciclismo',
      ca: 'Reset post-ciclisme',
      en: 'Post-cycling reset',
    },
    summary: {
      es: 'Descarga de tórax, cuello y cadera tras la bici.',
      ca: 'Descàrrega de tòrax, coll i maluc després de la bici.',
      en: 'Unload the thorax, neck and hips after riding.',
    },
    kind: 'post-workout',
    goal: 'recovery',
    level: 'beginner',
    regions: ['thoracic-spine', 'neck', 'hip-adductors'],
    timing: ['post-workout'],
    estimatedMinutes: 10,
    items: [
      { ref: 'wall-thoracic-extension', prescription: hold(1, 30, false, 0) },
      { ref: 'open-book-rotation', prescription: reps(1, 8, true, 0) },
      { ref: 'neck-controlled-rotation', prescription: reps(1, 6, true, 0) },
      {
        ref: 'half-kneeling-hip-flexor-glute-squeeze',
        prescription: hold(1, 30, true, 0),
      },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'swim-dryland',
    name: {
      es: 'Dry-land de natación',
      ca: 'Dry-land de natació',
      en: 'Swim dry-land',
    },
    summary: {
      es: 'Resistencia posterior de hombro, escápula y tórax.',
      ca: 'Resistència posterior d’espatlla, escàpula i tòrax.',
      en: 'Posterior shoulder, scapular and thoracic endurance.',
    },
    kind: 'focus',
    goal: 'scapular-control',
    level: 'intermediate',
    regions: ['shoulder-scapula', 'thoracic-spine'],
    timing: ['dedicated'],
    equipment: ['band', 'wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'wall-slide', prescription: reps(1, 10, false, 0) },
      { ref: 'band-pull-apart', prescription: reps(2, 15, false, 20) },
      { ref: 'prone-y-t-w', prescription: reps(2, 8, false, 20) },
      {
        ref: 'wall-shoulder-flexion-lift-off',
        prescription: reps(2, 6, true, 20),
      },
      { ref: 'serratus-wall-slide', prescription: reps(1, 8, false, 0) },
      { ref: 'quadruped-thoracic-rotation', prescription: reps(1, 6, true, 0) },
    ],
    safetyNotes: {
      es: 'No persigas más rango de forma automática; respeta el control.',
      ca: 'No busquis més rang de manera automàtica; respecta el control.',
      en: 'Do not chase more range automatically; keep control.',
    },
  }),

  definePlan({
    id: 'overhead-shoulder',
    name: {
      es: 'Hombro por encima de la cabeza',
      ca: 'Espatlla per sobre del cap',
      en: 'Overhead shoulder',
    },
    summary: {
      es: 'Movilidad y control del hombro en flexión overhead.',
      ca: 'Mobilitat i control de l’espatlla en flexió overhead.',
      en: 'Shoulder mobility and control in overhead flexion.',
    },
    kind: 'focus',
    goal: 'shoulder-flexion',
    level: 'intermediate',
    regions: ['shoulder-scapula', 'thoracic-spine'],
    timing: ['dedicated', 'pre-workout'],
    equipment: ['band', 'wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'wall-thoracic-extension', prescription: hold(1, 30, false, 0) },
      { ref: 'wall-slide', prescription: reps(1, 10, false, 0) },
      { ref: 'band-external-rotation', prescription: reps(2, 12, true, 20) },
      { ref: 'prone-y-t-w', prescription: reps(2, 8, false, 20) },
      { ref: 'overhead-carry', prescription: hold(2, 20, true, 30) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-football',
    name: {
      es: 'Pre-fútbol / fútbol sala',
      ca: 'Pre-futbol / futbol sala',
      en: 'Pre-football / futsal',
    },
    summary: {
      es: 'Programa multicomponente: carrera, fuerza, equilibrio y gestos.',
      ca: 'Programa multicomponent: carrera, força, equilibri i gestos.',
      en: 'Multicomponent: running, strength, balance and specific actions.',
    },
    kind: 'pre-workout',
    goal: 'adductor-length',
    level: 'intermediate',
    regions: ['hip-adductors', 'ankle-foot', 'knee'],
    timing: ['pre-workout'],
    estimatedMinutes: 12,
    items: [
      {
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
        prescription: hold(1, 90, false, 0),
      },
      { ref: 'adductor-rock-back', prescription: reps(1, 10, true, 0) },
      { ref: 'cossack-squat', prescription: reps(1, 6, true, 0) },
      { ref: 'lateral-lunge-shift', prescription: reps(1, 6, true, 0) },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 4, true, 0) },
      {
        ref: 'change-of-direction-brake-step',
        prescription: reps(2, 4, true, 20),
      },
    ],
    safetyNotes: {
      es: 'Prepara el cuerpo para el esfuerzo; no evita lesiones por sí solo.',
      ca: 'Prepara el cos per a l’esforç; no evita lesions per si sol.',
      en: 'It prepares the body for effort; it does not prevent injuries on its own.',
    },
  }),

  definePlan({
    id: 'pre-basketball',
    name: { es: 'Pre-baloncesto', ca: 'Pre-bàsquet', en: 'Pre-basketball' },
    summary: {
      es: 'Tobillo, aterrizajes y cambios de dirección antes de jugar.',
      ca: 'Turmell, aterratges i canvis de direcció abans de jugar.',
      en: 'Ankle, landings and change of direction before playing.',
    },
    kind: 'pre-workout',
    goal: 'knee-control',
    level: 'intermediate',
    regions: ['ankle-foot', 'knee', 'hip-adductors'],
    timing: ['pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      { ref: 'glute-bridge-march', prescription: reps(1, 8, true, 0) },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 5, true, 0) },
      { ref: 'lateral-bound-stick', prescription: reps(2, 5, true, 20) },
      { ref: 'snap-down-to-stick', prescription: reps(2, 5, false, 20) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-volleyball',
    name: { es: 'Pre-voleibol', ca: 'Pre-voleibol', en: 'Pre-volleyball' },
    summary: {
      es: 'Aterrizajes, tobillo y hombro para saltos y golpeos.',
      ca: 'Aterratges, turmell i espatlla per a salts i cops.',
      en: 'Landings, ankle and shoulder for jumps and hits.',
    },
    kind: 'pre-workout',
    goal: 'shoulder-flexion',
    level: 'intermediate',
    regions: ['ankle-foot', 'knee', 'shoulder-scapula'],
    timing: ['pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      { ref: 'wall-slide', prescription: reps(1, 8, false, 0) },
      { ref: 'scapular-push-up', prescription: reps(1, 10, false, 0) },
      { ref: 'snap-down-to-stick', prescription: reps(2, 5, false, 20) },
      { ref: 'pogo-hop-low', prescription: reps(2, 10, false, 20) },
    ],
    safetyNotes: {
      es: 'La evidencia preventiva en voleibol es limitada; usa el plan como preparación.',
      ca: 'L’evidència preventiva en voleibol és limitada; usa el pla com a preparació.',
      en: 'Preventive evidence in volleyball is limited; use this as preparation.',
    },
  }),

  definePlan({
    id: 'pre-racket',
    name: {
      es: 'Pre-tenis / pádel',
      ca: 'Pre-tenis / pàdel',
      en: 'Pre-tennis / padel',
    },
    summary: {
      es: 'Hombro, tórax, cadera y gesto progresivo de raqueta.',
      ca: 'Espatlla, tòrax, maluc i gest progressiu de raqueta.',
      en: 'Shoulder, thorax, hip and a progressive racket gesture.',
    },
    kind: 'pre-workout',
    goal: 'shoulder-external-rotation',
    level: 'intermediate',
    regions: ['shoulder-scapula', 'thoracic-spine', 'hip-adductors'],
    timing: ['pre-workout'],
    equipment: ['band'],
    estimatedMinutes: 12,
    items: [
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'band-pull-apart', prescription: reps(1, 12, false, 0) },
      { ref: 'quadruped-thoracic-rotation', prescription: reps(1, 6, true, 0) },
      { ref: 'hip-cars', prescription: reps(1, 4, true, 0) },
      {
        ref: 'practice-swing-progression',
        prescription: reps(2, 8, false, 20),
      },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-golf',
    name: { es: 'Pre-golf', ca: 'Pre-golf', en: 'Pre-golf' },
    summary: {
      es: 'Calentamiento general, movilidad de cadera y tórax y swing progresivo.',
      ca: 'Escalfament general, mobilitat de maluc i tòrax i swing progressiu.',
      en: 'General warm-up, hip and thoracic mobility and progressive swing.',
    },
    kind: 'pre-workout',
    goal: 'thoracic-rotation',
    level: 'beginner',
    regions: ['hip-adductors', 'thoracic-spine'],
    timing: ['pre-workout'],
    estimatedMinutes: 10,
    items: [
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
      { ref: 'hip-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'open-book-rotation', prescription: reps(1, 8, true, 0) },
      {
        ref: 'half-kneeling-thoracic-rotation',
        prescription: reps(1, 6, true, 0),
      },
      {
        ref: 'practice-swing-progression',
        prescription: reps(2, 8, false, 20),
      },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'strength-lower',
    name: {
      es: 'Fuerza: tren inferior',
      ca: 'Força: tren inferior',
      en: 'Strength: lower body',
    },
    summary: {
      es: 'Movilidad de tobillo y cadera y control en rango largo.',
      ca: 'Mobilitat de turmell i maluc i control en rang llarg.',
      en: 'Ankle and hip mobility and long-range control.',
    },
    kind: 'focus',
    goal: 'end-range-strength',
    level: 'intermediate',
    regions: ['ankle-foot', 'hip-adductors', 'knee'],
    timing: ['dedicated'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      { ref: 'deep-squat-pry', prescription: hold(1, 40, false, 0) },
      { ref: 'cossack-squat', prescription: reps(2, 6, true, 20) },
      { ref: 'glute-bridge-march', prescription: reps(2, 8, true, 20) },
      { ref: 'split-squat-isometric', prescription: hold(2, 20, true, 20) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'strength-upper',
    name: {
      es: 'Fuerza: tren superior',
      ca: 'Força: tren superior',
      en: 'Strength: upper body',
    },
    summary: {
      es: 'Hombro y escápula con fuerza en rango amplio.',
      ca: 'Espatlla i escàpula amb força en rang ampli.',
      en: 'Shoulder and scapula with wide-range strength.',
    },
    kind: 'focus',
    goal: 'end-range-strength',
    level: 'intermediate',
    regions: ['shoulder-scapula', 'thoracic-spine'],
    timing: ['dedicated'],
    equipment: ['band', 'wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'wall-slide', prescription: reps(1, 10, false, 0) },
      { ref: 'scapular-push-up', prescription: reps(2, 10, false, 20) },
      { ref: 'band-pull-apart', prescription: reps(2, 15, false, 20) },
      { ref: 'bottoms-up-carry', prescription: hold(2, 20, true, 30) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-weightlifting',
    name: {
      es: 'Pre-halterofilia',
      ca: 'Pre-halterofília',
      en: 'Pre-weightlifting',
    },
    summary: {
      es: 'Tobillo, cadera, tórax y hombro para levantar por encima de la cabeza.',
      ca: 'Turmell, maluc, tòrax i espatlla per aixecar per sobre del cap.',
      en: 'Ankle, hip, thorax and shoulder to lift overhead.',
    },
    kind: 'pre-workout',
    goal: 'shoulder-flexion',
    level: 'intermediate',
    regions: ['ankle-foot', 'thoracic-spine', 'shoulder-scapula'],
    timing: ['pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      { ref: 'deep-squat-pry', prescription: hold(1, 40, false, 0) },
      { ref: 'wall-thoracic-extension', prescription: hold(1, 30, false, 0) },
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'overhead-carry', prescription: hold(2, 20, true, 30) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-crossfit',
    name: {
      es: 'Pre-CrossFit / funcional',
      ca: 'Pre-CrossFit / funcional',
      en: 'Pre-CrossFit / functional',
    },
    summary: {
      es: 'Preparación general para sesiones funcionales y variadas.',
      ca: 'Preparació general per a sessions funcionals i variades.',
      en: 'General prep for varied functional sessions.',
    },
    kind: 'pre-crossfit',
    goal: 'general-mobility',
    level: 'intermediate',
    regions: ['shoulder-scapula', 'thoracic-spine', 'ankle-foot'],
    timing: ['pre-crossfit', 'pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 10,
    items: [
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
      { ref: 'deep-squat-pry', prescription: hold(1, 30, false, 0) },
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'scapular-push-up', prescription: reps(1, 10, false, 0) },
      { ref: 'snap-down-to-stick', prescription: reps(2, 5, false, 20) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-striking',
    name: { es: 'Pre-striking', ca: 'Pre-striking', en: 'Pre-striking' },
    summary: {
      es: 'Cadera, aductores y gestos progresivos de golpeo.',
      ca: 'Maluc, adductors i gestos progressius de cop.',
      en: 'Hip, adductors and progressive striking gestures.',
    },
    kind: 'pre-combat',
    goal: 'hip-rotation',
    level: 'intermediate',
    regions: ['hip-adductors', 'thoracic-spine', 'neck'],
    timing: ['pre-combat', 'pre-workout'],
    estimatedMinutes: 10,
    items: [
      { ref: 'hip-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'adductor-rock-back', prescription: reps(1, 10, true, 0) },
      { ref: 'shadow-swing-progression', prescription: reps(2, 6, true, 20) },
      { ref: 'shadow-kick-progression', prescription: reps(2, 5, true, 20) },
      { ref: 'neck-controlled-rotation', prescription: reps(1, 6, true, 0) },
    ],
    safetyNotes: {
      es: 'Evita intensidad máxima en frío; progresa de suave a específico.',
      ca: 'Evita la intensitat màxima en fred; progressa de suau a específic.',
      en: 'Avoid max intensity while cold; progress from easy to specific.',
    },
  }),

  definePlan({
    id: 'pre-grappling',
    name: { es: 'Pre-grappling', ca: 'Pre-grappling', en: 'Pre-grappling' },
    summary: {
      es: 'Cadera, tronco y cuello para grappling y suelo.',
      ca: 'Maluc, tronc i coll per a grappling i terra.',
      en: 'Hip, trunk and neck for grappling and ground work.',
    },
    kind: 'pre-combat',
    goal: 'hip-rotation',
    level: 'intermediate',
    regions: ['hip-adductors', 'thoracic-spine', 'neck'],
    timing: ['pre-combat', 'pre-workout'],
    estimatedMinutes: 12,
    items: [
      { ref: 'ninety-ninety-hip-switch', prescription: reps(1, 8, false, 0) },
      { ref: 'quadruped-thoracic-rotation', prescription: reps(1, 6, true, 0) },
      { ref: 'adductor-rock-back', prescription: reps(1, 10, true, 0) },
      { ref: 'bird-dog-reach', prescription: reps(2, 6, true, 20) },
      { ref: 'neck-isometric-four-way', prescription: hold(1, 6, false, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-climbing',
    name: { es: 'Pre-escalada', ca: 'Pre-escalada', en: 'Pre-climbing' },
    summary: {
      es: 'Antebrazo y dedos dosificados, escápula y hombro.',
      ca: 'Avantbraç i dits dosificats, escàpula i espatlla.',
      en: 'Dosed forearm and fingers, plus scapula and shoulder.',
    },
    kind: 'pre-workout',
    goal: 'wrist-extension',
    level: 'intermediate',
    regions: ['wrist-elbow', 'shoulder-scapula', 'thoracic-spine'],
    timing: ['pre-workout'],
    estimatedMinutes: 10,
    items: [
      { ref: 'finger-tendon-glides', prescription: reps(1, 6, false, 0) },
      { ref: 'wrist-extension-rock', prescription: reps(1, 8, false, 0) },
      { ref: 'scapular-push-up', prescription: reps(1, 10, false, 0) },
      { ref: 'wall-slide', prescription: reps(1, 8, false, 0) },
      { ref: 'prone-y-t-w', prescription: reps(1, 8, false, 0) },
    ],
    safetyNotes: {
      es: 'Evita estiramientos agresivos de dedos; carga de forma conservadora.',
      ca: 'Evita estiraments agressius dels dits; carrega de manera conservadora.',
      en: 'Avoid aggressive finger stretching; load conservatively.',
    },
  }),

  definePlan({
    id: 'pre-hiking',
    name: { es: 'Pre-senderismo', ca: 'Pre-senderisme', en: 'Pre-hiking' },
    summary: {
      es: 'Pie, tobillo, cadera y equilibrio para el desnivel y el terreno.',
      ca: 'Peu, turmell, maluc i equilibri per al desnivell i el terreny.',
      en: 'Foot, ankle, hip and balance for gradient and terrain.',
    },
    kind: 'pre-workout',
    goal: 'ankle-dorsiflexion',
    level: 'beginner',
    regions: ['ankle-foot', 'hip-adductors', 'knee'],
    timing: ['morning', 'pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 10,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      {
        ref: 'bent-knee-soleus-mobilization',
        prescription: reps(1, 8, true, 0),
      },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 5, true, 0) },
      { ref: 'lateral-lunge-shift', prescription: reps(1, 6, true, 0) },
      { ref: 'glute-bridge-march', prescription: reps(1, 8, true, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'post-hiking',
    name: {
      es: 'Recuperación de montaña',
      ca: 'Recuperació de muntanya',
      en: 'Mountain recovery',
    },
    summary: {
      es: 'Descarga de gemelo, sóleo, cadera y pies tras el desnivel.',
      ca: 'Descàrrega de bessó, soli, maluc i peus després del desnivell.',
      en: 'Unload calf, soleus, hips and feet after the gradient.',
    },
    kind: 'post-workout',
    goal: 'recovery',
    level: 'beginner',
    regions: ['ankle-foot', 'hip-adductors'],
    timing: ['post-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'soleus-stretch', prescription: hold(1, 30, true, 0) },
      { ref: 'gastrocnemius-stretch', prescription: hold(1, 30, true, 0) },
      {
        ref: 'half-kneeling-hip-flexor-glute-squeeze',
        prescription: hold(1, 30, true, 0),
      },
      { ref: 'controlled-calf-raise', prescription: reps(2, 10, false, 30) },
      { ref: 'cat-cow', prescription: reps(1, 8, false, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-gymnastics',
    name: {
      es: 'Pre-gimnasia / calistenia',
      ca: 'Pre-gimnàstica / calistènia',
      en: 'Pre-gymnastics / calisthenics',
    },
    summary: {
      es: 'Muñeca, hombro, escápula y control activo en rangos amplios.',
      ca: 'Canell, espatlla, escàpula i control actiu en rangs amplis.',
      en: 'Wrist, shoulder, scapula and active control in wide ranges.',
    },
    kind: 'pre-workout',
    goal: 'shoulder-flexion',
    level: 'intermediate',
    regions: ['wrist-elbow', 'shoulder-scapula', 'thoracic-spine'],
    timing: ['pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'wrist-extension-rock', prescription: reps(1, 8, false, 0) },
      { ref: 'wrist-flexion-rock', prescription: reps(1, 8, false, 0) },
      { ref: 'shoulder-cars', prescription: reps(1, 4, true, 0) },
      { ref: 'wall-slide', prescription: reps(1, 8, false, 0) },
      { ref: 'scapular-push-up', prescription: reps(2, 10, false, 20) },
      { ref: 'toe-yoga', prescription: reps(1, 6, true, 0) },
    ],
    safetyNotes: SAFE,
  }),

  definePlan({
    id: 'pre-ski',
    name: {
      es: 'Pre-esquí / snowboard',
      ca: 'Pre-esquí / snowboard',
      en: 'Pre-ski / snowboard',
    },
    summary: {
      es: 'Tobillo, cadera y estabilidad multidireccional progresiva.',
      ca: 'Turmell, maluc i estabilitat multidireccional progressiva.',
      en: 'Ankle, hip and progressive multidirectional stability.',
    },
    kind: 'pre-workout',
    goal: 'knee-control',
    level: 'intermediate',
    regions: ['ankle-foot', 'knee', 'hip-adductors'],
    timing: ['pre-workout'],
    equipment: ['wall'],
    estimatedMinutes: 12,
    items: [
      { ref: 'ankle-knee-to-wall', prescription: reps(1, 8, true, 0) },
      { ref: 'single-leg-balance-reach', prescription: reps(1, 5, true, 0) },
      { ref: 'cossack-squat', prescription: reps(1, 6, true, 0) },
      { ref: 'lateral-lunge-shift', prescription: reps(1, 6, true, 0) },
      { ref: 'snap-down-to-stick', prescription: reps(2, 5, false, 20) },
    ],
    safetyNotes: SAFE,
  }),
]

export const multisportPlans = [...universalPlans, ...sportPlans]
