import type { Weekday } from '../profile/types'
import type { BodyRegion, SportId } from '../shared/taxonomy'
import type { EvidenceLevel } from '../shared/taxonomy'

/**
 * Familias editoriales de deportes. Agrupan demandas parecidas para poder
 * ofrecer perfiles iniciales sin enumerar cada deporte por separado.
 *
 * IMPORTANTE: los pesos de este catálogo son **prioridades editoriales**, no
 * probabilidades de lesión ni umbrales clínicos. Se normalizan al combinarlos.
 */
export type SportFamily =
  | 'strength'
  | 'endurance'
  | 'mountain'
  | 'team'
  | 'racket'
  | 'combat'
  | 'precision'
  | 'climbing'
  | 'gymnastics'
  | 'water'
  | 'snow'
  | 'general'

/**
 * Capacidades de movimiento reutilizables. Son el vocabulario común con el que
 * se describe lo que exige cada deporte y lo que trabaja cada ejercicio.
 */
export type MovementCapacity =
  | 'foot-ankle-dorsiflexion'
  | 'plantar-flexion'
  | 'foot-intrinsic'
  | 'gastrocnemius-soleus'
  | 'hip-flexion'
  | 'hip-extension'
  | 'hip-rotation'
  | 'hip-abduction'
  | 'adductor-length'
  | 'hamstring-length'
  | 'knee-alignment'
  | 'eccentric-control'
  | 'unilateral-balance'
  | 'proprioception'
  | 'landing-control'
  | 'change-of-direction'
  | 'spinal-flexion'
  | 'spinal-extension'
  | 'thoracic-extension'
  | 'thoracic-rotation'
  | 'lumbo-pelvic-control'
  | 'anti-rotation'
  | 'force-transfer'
  | 'shoulder-flexion'
  | 'shoulder-rotation'
  | 'scapular-control'
  | 'serratus-control'
  | 'rotator-cuff'
  | 'posterior-shoulder-endurance'
  | 'rotation-deceleration'
  | 'elbow-forearm'
  | 'wrist-hand'
  | 'finger-tendon'
  | 'neck-control'
  | 'grappling-control'
  | 'end-range-strength'
  | 'reactivity'

/** Acciones dominantes de un deporte, para orientar gestos y potenciación. */
export type MovementAction =
  | 'squat'
  | 'hinge'
  | 'push'
  | 'pull'
  | 'rotation'
  | 'anti-rotation'
  | 'gait'
  | 'sprint'
  | 'jump'
  | 'landing'
  | 'change-of-direction'
  | 'kick'
  | 'strike'
  | 'throw'
  | 'swing'
  | 'carry'
  | 'overhead'
  | 'swim'
  | 'paddle'
  | 'climb'
  | 'grab'
  | 'grappling'
  | 'breathing'
  | 'balance'

/** Tipo de sesión o contexto de práctica de un deporte. */
export type SportSessionType =
  | 'strength'
  | 'power'
  | 'hypertrophy'
  | 'endurance'
  | 'speed'
  | 'skill'
  | 'mobility'
  | 'combat'
  | 'grappling'
  | 'team'
  | 'competition'
  | 'recovery'
  | 'general'

/**
 * Fase de una sesión. Las cuatro primeras son el calentamiento RAMP
 * (Raise, Activate, Mobilise, Potentiate); el resto son trabajo principal y
 * vuelta a la calma.
 */
export type SessionPhase =
  | 'raise'
  | 'activate'
  | 'mobilise'
  | 'potentiate'
  | 'main'
  | 'cooldown'
  | 'recovery'

/** Señales de carga que conviene dosificar (no son diagnósticos). */
export type LoadSignal =
  | 'ground-reaction'
  | 'eccentric'
  | 'overhead'
  | 'sprint'
  | 'impact'
  | 'grip'
  | 'rotational'
  | 'endurance'
  | 'jump'

/** Regla de prioridad editorial: qué trabajar y con qué peso relativo. */
export type PriorityRule = {
  /** Clave i18n del motivo (el dominio nunca devuelve texto traducido). */
  key: string
  weight: number
  regions?: BodyRegion[]
  capacities?: MovementCapacity[]
  actions?: MovementAction[]
}

/** Variante de un deporte (p. ej. trail dentro de running). */
export type SportVariant = {
  id: string
  nameKey: string
}

/**
 * Regla de exclusión previa a una sesión del deporte. `when: 'imminent'` solo
 * aplica si la próxima sesión está dentro de la ventana configurada.
 */
export type SportPreSessionRule = {
  when: 'always' | 'imminent'
  excludeMethods: string[]
  reasonKey: string
}

/**
 * Perfil de un deporte: dirigido por datos y ampliable sin tocar el motor.
 * Añadir un deporte es añadir una entrada al catálogo.
 */
export type SportProfile = {
  id: SportId
  slug: string
  /** Clave i18n del nombre. */
  nameKey: string
  /** Clave i18n de la descripción. */
  descriptionKey: string
  family: SportFamily
  variants?: SportVariant[]
  /** Demandas por capacidad (0–1, prioridad editorial). */
  movementDemands: Partial<Record<MovementCapacity, number>>
  /** Demandas por región corporal (0–1, prioridad editorial). */
  regionDemands: Partial<Record<BodyRegion, number>>
  dominantActions: MovementAction[]
  sessionTypes: SportSessionType[]
  preparationPriorities: PriorityRule[]
  recoveryPriorities: PriorityRule[]
  loadSignals: LoadSignal[]
  suggestedAssessments: string[]
  defaultPlanIds: string[]
  evidenceLevel: EvidenceLevel
  /**
   * Momento preferido de la preparación, usado por el recomendador.
   * Si falta, se asume `dedicated`.
   */
  preferredTiming?: 'morning' | 'pre-workout' | 'pre-crossfit' | 'pre-combat'
  /** Reglas de exclusión antes de una sesión (p. ej. evitar excéntricos). */
  preSessionRules?: SportPreSessionRule[]
  /** Actividades históricas equivalentes (migración y aliases). */
  activityAliases?: string[]
}

export type SportCatalog = {
  version: string
  sports: SportProfile[]
}

export type SportPriority = 'primary' | 'secondary'
export type SportLevel = 'beginner' | 'intermediate' | 'advanced'
export type SeasonPhase = 'off' | 'pre-season' | 'in-season' | 'recovery'

/**
 * Selección concreta de un deporte por parte del usuario. Varios deportes por
 * perfil, cada uno con su prioridad, frecuencia y contexto.
 */
export type UserSportProfile = {
  sportId: SportId
  priority: SportPriority
  level: SportLevel
  weeklyFrequency: number
  sessionMinutes: number
  days: Weekday[]
  sessionTypes: SportSessionType[]
  /** Fecha/hora de la próxima sesión o competición, si se conoce. */
  nextSessionAt?: string
  /** Lado dominante cuando es relevante (p. ej. raqueta). */
  dominantSide?: 'left' | 'right' | 'none'
  seasonPhase?: SeasonPhase
  /** Nombre libre para el deporte personalizado "otro". */
  customName?: string
}

/** Vector de demanda combinado de uno o varios deportes. */
export type DemandVector = {
  regions: Partial<Record<BodyRegion, number>>
  capacities: Partial<Record<MovementCapacity, number>>
  actions: Partial<Record<MovementAction, number>>
  sessionTypes: SportSessionType[]
  loadSignals: LoadSignal[]
  /** Capacidades que el usuario preguntó por prioridad. */
  customName?: string
}
