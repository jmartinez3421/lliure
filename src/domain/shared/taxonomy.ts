export type BodyRegion =
  | 'ankle-foot'
  | 'knee'
  | 'hip-adductors'
  | 'thoracic-spine'
  | 'shoulder-scapula'
  | 'wrist-elbow'
  | 'neck'
  | 'full-body'

/** Regiones corporales en orden canónico (arriba → abajo) para mapas y listas. */
export const BODY_REGIONS: BodyRegion[] = [
  'neck',
  'shoulder-scapula',
  'thoracic-spine',
  'wrist-elbow',
  'hip-adductors',
  'knee',
  'ankle-foot',
  'full-body',
]

export type Method =
  | 'car'
  | 'dynamic'
  | 'static'
  | 'pnf'
  | 'isometric'
  | 'loaded-rom'
  | 'loaded-stretch'
  | 'eccentric'
  | 'foam-rolling'
  | 'breathing'

export type EvidenceLevel =
  | 'high'
  | 'moderate'
  | 'limited'
  | 'low'
  | 'expert-practice'
  | 'expert-consensus'

/**
 * Catálogo de deportes. Los cuatro originales (crossfit, kickboxing, mma,
 * hiking) se conservan con el mismo id para no invalidar datos persistidos.
 * El motor de recomendación no enumera deportes: los resuelve por catálogo.
 */
export type SportId =
  // Fuerza
  | 'strength-training'
  | 'powerlifting'
  | 'weightlifting'
  | 'crossfit'
  | 'calisthenics'
  | 'bodybuilding'
  // Resistencia y montaña
  | 'running'
  | 'trail-running'
  | 'road-cycling'
  | 'mtb'
  | 'swimming'
  | 'triathlon'
  | 'hiking'
  // Equipo y cancha
  | 'football'
  | 'futsal'
  | 'basketball'
  | 'volleyball'
  | 'handball'
  | 'rugby'
  | 'hockey'
  // Raqueta y precisión
  | 'tennis'
  | 'padel'
  | 'badminton'
  | 'golf'
  // Combate
  | 'boxing'
  | 'kickboxing'
  | 'mma'
  | 'bjj'
  | 'judo'
  | 'wrestling'
  // Otros
  | 'climbing'
  | 'gymnastics'
  | 'rowing'
  | 'skiing'
  // General y personalizado
  | 'general'
  | 'other'

export type Sport = SportId

export type Timing =
  | 'morning'
  | 'pre-workout'
  | 'pre-crossfit'
  | 'pre-combat'
  | 'post-workout'
  | 'evening'
  | 'dedicated'
  | 'night'

export type Equipment =
  | 'none'
  | 'wall'
  | 'band'
  | 'pvc'
  | 'bar'
  | 'bench'
  | 'box'
  | 'foam-roller'
  | 'kettlebell'
  | 'dumbbell'
  | 'chair'
  | 'towel'
  | 'slider'
  | 'mat'
  | 'pull-up-bar'
  | 'steps'

export type Movement =
  | 'squat'
  | 'hinge'
  | 'push'
  | 'pull'
  | 'rotation'
  | 'anti-rotation'
  | 'gait'
  | 'jump'
  | 'landing'
  | 'kick'
  | 'strike'
  | 'carry'
  | 'overhead'
  | 'breathing'

export type Goal =
  | 'ankle-dorsiflexion'
  | 'hip-rotation'
  | 'adductor-length'
  | 'thoracic-extension'
  | 'thoracic-rotation'
  | 'shoulder-flexion'
  | 'shoulder-external-rotation'
  | 'scapular-control'
  | 'wrist-extension'
  | 'neck-control'
  | 'knee-control'
  | 'end-range-strength'
  | 'recovery'
  | 'general-mobility'
