import { describe, expect, it } from 'vitest'
import { exerciseClips } from '@/content/animations'
import { sampleDepth } from '@/domain/mascot/depth'
import {
  length,
  rotate,
  solvePose3d,
  subtract,
  type Quat,
  type Vec3,
} from '@/domain/mascot/pose3d'
import { lowestPoint } from '@/domain/mascot/validate3d'
import { REVIEW_BATCHES } from '@/features/dev/review-batches'

const find = (id: string) => exerciseClips.find((clip) => clip.id === id)!
const at = (id: string, progress: number) => {
  const { pose } = sampleDepth(find(id), progress)!
  return { pose, ...solvePose3d(pose) }
}
const steps = Array.from({ length: 48 }, (_, i) => i / 48)
const between = (a: Quat, b: Quat) => {
  const dot = Math.abs(a.reduce((sum, value, i) => sum + value * b[i]!, 0))
  return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI
}
/** Lo que se dobla una articulación, en grados. */
const bent = (a: Vec3, joint: Vec3, b: Vec3) => {
  const [first, second] = [subtract(joint, a), subtract(b, joint)]
  const dot = first.reduce((sum, value, i) => sum + value * second[i]!, 0)
  const cos = dot / length(first) / length(second)
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI
}
const elbow = (id: string, step: number, side: 'L' | 'R') => {
  const { bones } = at(id, step)
  return bent(
    bones[`upperArm${side}`].position,
    bones[`forearm${side}`].position,
    bones[`paw${side}`].position,
  )
}
const knee = (id: string, step: number, side: 'L' | 'R') => {
  const { bones } = at(id, step)
  return bent(
    bones[`thigh${side}`].position,
    bones[`shin${side}`].position,
    bones[`foot${side}`].position,
  )
}

const SAMPLES = 200
const done = REVIEW_BATCHES.slice(0, 7)
const slow = done
  .filter(({ name }) => !name.startsWith('Dinámicos'))
  .flatMap(({ ids }) => ids)
const all = done.flatMap(({ ids }) => ids)

describe('el movimiento es continuo', () => {
  it.each(slow)('%s: ni codos ni manos dan tirones', (id) => {
    const ms = find(id).cycleDurationMs / SAMPLES
    let before = at(id, 0).bones
    let elbows = 0
    let hands = 0
    for (let step = 1; step <= SAMPLES; step += 1) {
      const now = at(id, step / SAMPLES).bones
      for (const side of ['L', 'R'] as const) {
        const moved = length(
          subtract(
            now[`forearm${side}`].position,
            before[`forearm${side}`].position,
          ),
        )
        const turned = between(
          now[`paw${side}`].rotation,
          before[`paw${side}`].rotation,
        )
        elbows = Math.max(elbows, moved / ms)
        hands = Math.max(hands, turned / ms)
      }
      before = now
    }
    // Unidades y grados por milisegundo.
    expect(elbows).toBeLessThan(0.3)
    expect(hands).toBeLessThan(0.7)
  })

  it.each(all)('%s: los pies no cambian de golpe', (id) => {
    let before = at(id, 0).bones
    for (let step = 1; step <= 400; step += 1) {
      const now = at(id, step / 400).bones
      for (const foot of ['footL', 'footR'] as const) {
        const turned = between(now[foot].rotation, before[foot].rotation)
        expect(turned, `${foot} en ${step / 400}`).toBeLessThan(8)
      }
      before = now
    }
  })
})

describe('técnica', () => {
  it.each(['single-leg-balance-reach', 'single-leg-balance-y-reach'])(
    '%s: el pie de apoyo no se levanta y el libre no se posa',
    (id) => {
      for (const step of steps) {
        const { bones } = at(id, step)
        expect(bones.footR.position[1]).toBeLessThan(14.5)
        expect(bones.footL.position[1]).toBeGreaterThan(17)
      }
    },
  )

  it('el hip airplane mantiene la rodilla de apoyo estable', () => {
    const bends = steps.map((step) => knee('hip-airplane', step, 'R'))
    expect(Math.max(...bends) - Math.min(...bends)).toBeLessThan(8)
  })

  it.each(['scapular-pull-up', 'scapular-push-up', 'serratus-press-up'])(
    '%s: codos rectos',
    (id) => {
      for (const step of steps) {
        expect(elbow(id, step, 'L')).toBeLessThan(21)
        expect(elbow(id, step, 'R')).toBeLessThan(21)
      }
    },
  )
  it('el brazo que se despega de la pared va recto', () => {
    for (const step of steps) {
      expect(elbow('wall-shoulder-flexion-lift-off', step, 'R')).toBeLessThan(
        15,
      )
    }
  })

  it.each(['step-down-slow', 'deceleration-step-down'])(
    '%s: el pie llega a tocar el suelo',
    (id) => {
      const low = Math.min(
        ...steps.map((step) => at(id, step).bones.footL.position[1]),
      )
      expect(low).toBeLessThan(17)
      const clip = find(id)
      for (const step of steps) {
        expect(lowestPoint(sampleDepth(clip, step)!.pose)).toBeGreaterThan(-4)
      }
    },
  )

  it('la sentadilla española dobla la rodilla entre 60 y 70 grados', () => {
    for (const step of steps) {
      for (const side of ['L', 'R'] as const) {
        const angle = knee('spanish-squat-isometric', step, side)
        expect(angle).toBeGreaterThan(58)
        expect(angle).toBeLessThan(72)
      }
    }
  })

  it('en el cambio de dirección el pie apoyado no patina', () => {
    const id = 'change-of-direction-brake-step'
    const planted = steps
      .filter((step) => step >= 0.17 && step <= 0.45)
      .map((step) => at(id, step).bones.footL.position)
    for (const axis of [0, 2] as const) {
      const values = planted.map((point) => point[axis])
      expect(Math.max(...values) - Math.min(...values)).toBeLessThan(3)
    }
  })
  it('en el cambio de dirección las manos rodean el tronco', () => {
    for (let step = 0; step < 200; step += 1) {
      const { bones } = at('change-of-direction-brake-step', step / 200)
      const [x, y, z, w] = bones.chest.rotation
      const back: Quat = [0 - x, 0 - y, 0 - z, w]
      for (const paw of ['pawL', 'pawR'] as const) {
        const local = rotate(
          subtract(bones[paw].position, bones.chest.position),
          back,
        )
        const inside = Math.hypot(local[0] / 26, local[2] / 24)
        expect(inside, `${paw} en ${step / 200}`).toBeGreaterThan(1)
      }
    }
  })

  it('enhebrar la aguja no levanta las rodillas', () => {
    for (const step of steps) {
      const { bones } = at('thoracic-rotation-quadruped', step)
      expect(bones.shinR.position[1]).toBeLessThan(16)
    }
  })
})

describe('brazo y tronco', () => {
  const track = <T>(read: (step: number) => T) =>
    steps.map((step) => read(step))
  const spread = (points: readonly Vec3[]) =>
    Math.max(
      ...([0, 1, 2] as const).map((axis) => {
        const values = points.map((point) => point[axis])
        return Math.max(...values) - Math.min(...values)
      }),
    )
  const bone = (id: string, name: 'forearmR' | 'pawR' | 'chest' | 'pelvis') =>
    track((step) => at(id, step).bones[name].position)
  /** Hacia dónde mira un hueso, en grados a su izquierda. */
  const yaw = (id: string, step: number, name: 'chest' | 'pelvis' | 'head') => {
    const [x, , z] = rotate([0, 0, 1], at(id, step).bones[name].rotation)
    return (Math.atan2(x, z) * 180) / Math.PI
  }

  it.each(['forearm-pronation-supination', 'band-external-rotation'])(
    '%s: el codo no se mueve del costado',
    (id) => {
      expect(spread(bone(id, 'forearmR'))).toBeLessThan(3)
      for (const step of steps) {
        const { forearmR, chest } = at(id, step).bones
        expect(chest.position[0] - forearmR.position[0]).toBeLessThan(42)
      }
    },
  )
  it('la prono-supinación lleva la palma de abajo arriba', () => {
    const id = 'forearm-pronation-supination'
    const palm = track((step) => {
      const { pawR } = at(id, step).bones
      return rotate([0, 0, -1], pawR.rotation)[1]
    })
    expect(Math.min(...palm)).toBeLessThan(-0.95)
    expect(Math.max(...palm)).toBeGreaterThan(0.95)
  })
  it('la rotación externa abre el antebrazo hacia fuera', () => {
    const hand = bone('band-external-rotation', 'pawR').map(([x]) => x)
    expect(Math.max(...hand)).toBeGreaterThan(-15)
    expect(Math.min(...hand)).toBeLessThan(-62)
  })
  it.each(['shoulder-car', 'shoulder-cars'])(
    '%s: el brazo da la vuelta entera y el tronco no se mueve',
    (id) => {
      const hand = bone(id, 'pawR')
      const range = (axis: 0 | 1 | 2) => {
        const values = hand.map((point) => point[axis])
        return Math.max(...values) - Math.min(...values)
      }
      expect(range(1)).toBeGreaterThan(150)
      expect(range(2)).toBeGreaterThan(90)
      expect(spread(bone(id, 'chest'))).toBeLessThan(2)
    },
  )
  it('el círculo de muñeca es entero y no mueve el antebrazo', () => {
    const tips = track((step) =>
      rotate([0, -20, 0], at('wrist-car', step).bones.pawR.rotation),
    )
    for (const axis of [0, 1] as const) {
      const values = tips.map((tip) => tip[axis])
      expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(16)
    }
    expect(spread(bone('wrist-car', 'pawR'))).toBeLessThan(1)
  })
  it('la apertura con banda va con los codos rectos', () => {
    for (const step of steps) {
      expect(elbow('band-pull-apart', step, 'R')).toBeLessThan(15)
    }
    const hand = bone('band-pull-apart', 'pawR').map(([x]) => x)
    expect(Math.min(...hand)).toBeLessThan(-100)
  })
  it('el Pallof estira los brazos sin girar el tronco', () => {
    expect(elbow('pallof-press-hold', 0.5, 'R')).toBeLessThan(35)
    expect(elbow('pallof-press-hold', 0, 'R')).toBeGreaterThan(80)
    for (const step of steps) {
      expect(Math.abs(yaw('pallof-press-hold', step, 'chest'))).toBeLessThan(2)
    }
  })
  it('el brazo cruzado pasa por delante del pecho y el otro lo sujeta', () => {
    for (const step of steps) {
      const { pawL, pawR, forearmR } = at(
        'cross-body-posterior-shoulder-stretch',
        step,
      ).bones
      expect(pawR.position[0]).toBeGreaterThan(30)
      const arm = subtract(pawR.position, forearmR.position)
      const hold = subtract(pawL.position, forearmR.position)
      // Distancia de la mano que tira a la línea del antebrazo.
      const along =
        arm.reduce((sum, n, i) => sum + n * hold[i]!, 0) / length(arm) ** 2
      const gap = hold.map((n, i) => n - arm[i]! * along)
      expect(Math.hypot(...gap)).toBeLessThan(20)
    }
  })
  it('arrodillado, gira el pecho a los dos lados y la pelvis no', () => {
    const id = 'half-kneeling-thoracic-rotation'
    const chest = track((step) => yaw(id, step, 'chest'))
    expect(Math.max(...chest)).toBeGreaterThan(35)
    expect(Math.min(...chest)).toBeLessThan(-35)
    for (const step of steps) {
      expect(Math.abs(yaw(id, step, 'pelvis'))).toBeLessThan(5)
    }
  })
})
