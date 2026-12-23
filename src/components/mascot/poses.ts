import type { JointAngles, WolfView } from './pose-types'
import { grounded } from './skeleton'

/** Poses de partida: de pie, relajado. Los clips completan con ellas. */
export const NEUTRAL: Readonly<Record<WolfView, JointAngles>> = {
  side: grounded(
    {
      tailRot: 10,
      shoulderL: 8,
      elbowL: 14,
      shoulderR: -4,
      elbowR: 14,
      hipL: 5,
      kneeL: 4,
      hipR: -3,
      kneeR: 2,
    },
    'side',
  ),
  front: grounded(
    {
      shoulderL: 14,
      elbowL: 8,
      shoulderR: 14,
      elbowR: 8,
      hipL: 6,
      kneeL: 4,
      hipR: 6,
      kneeR: 4,
    },
    'front',
  ),
}
