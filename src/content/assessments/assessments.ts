import type { AssessmentProtocol } from '../../domain/assessment/types'

/**
 * Protocolos de evaluación de la guía. No son pruebas diagnósticas: sirven para
 * observar tendencias comparando siempre las mismas condiciones.
 */
export const assessments: AssessmentProtocol[] = [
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
    },
    unit: 'cm',
    sides: 'both',
    instructions: {
      es: [
        'Coloca el pie con el talón apoyado y el segundo dedo alineado.',
        'Lleva la rodilla a tocar la pared sin levantar el talón.',
        'Registra la distancia máxima del dedo a la pared.',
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
    },
    unit: 'score',
    sides: 'none',
    instructions: {
      es: [
        'Graba una sentadilla profunda relajada desde el frente y de lado.',
        'Guarda el vídeo localmente para comparar tendencias.',
        'No interpretes el resultado como déficit articular concreto.',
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
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Siéntate en posición 90/90 sin apoyo de manos.',
        'Mide el ángulo que puedes mantener activamente.',
        'Compara siempre el mismo lado y el mismo protocolo.',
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
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Tumbado boca arriba, eleva la pierna recta sin arquear la lumbar.',
        'Registra el ángulo máximo controlado.',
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
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'De espaldas a la pared, sube los brazos sin despegar la lumbar.',
        'Registra el ángulo máximo sin compensar.',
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
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Con el codo a 90° pegado al cuerpo, rota hacia fuera.',
        'Estandariza posición, instrumento y calentamiento.',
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
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'Sentado con las rodillas juntas, cruza los brazos sobre el pecho.',
        'Rota el tronco al máximo controlado y registra el ángulo.',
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
    },
    unit: 'degrees',
    sides: 'both',
    instructions: {
      es: [
        'En cuadrupedia, mide la extensión de muñeca tolerable sin dolor.',
        'Registra solo si no hay dolor.',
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
    },
    unit: 'score',
    sides: 'none',
    instructions: {
      es: [
        'Ejecuta cada tarea con la misma carga y orden.',
        'Puntúa el control percibido de forma consistente.',
        'No lo interpretes como prueba de déficit articular.',
      ],
    },
    evidence: [{ level: 'expert-practice' }],
  },
]
