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
import { dynamicClips } from '@/content/animations/dynamic'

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
const all = exerciseClips.map(({ id }) => id)
/** Los saltos y golpes son rápidos a propósito. */
const slow = all.filter((id) => !dynamicClips.some((clip) => clip.id === id))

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

const track = <T>(read: (step: number) => T) => steps.map((step) => read(step))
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

describe('brazo y tronco', () => {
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

describe('sentado y cuello', () => {
  const neck = [
    'cervical-rotation',
    'neck-controlled-rotation',
    'upper-trap-stretch',
    'levator-scapulae-stretch',
  ]
  it.each(neck)('%s: hombros y tronco quietos', (id) => {
    for (const name of ['upperArmL', 'upperArmR', 'chest'] as const) {
      expect(
        spread(track((step) => at(id, step).bones[name].position)),
      ).toBeLessThan(2)
    }
  })
  it.each(neck.slice(0, 2))('%s: gira la cabeza a los dos lados', (id) => {
    const turn = track((step) => yaw(id, step, 'head'))
    expect(Math.max(...turn)).toBeGreaterThan(50)
    expect(Math.min(...turn)).toBeLessThan(-50)
  })
  it('el trapecio inclina la oreja al hombro contrario sin tirar', () => {
    const { bones } = at('upper-trap-stretch', 0.5)
    const up = rotate([0, 1, 0], bones.head.rotation)
    expect(up[0]).toBeGreaterThan(0.5)
    for (const paw of ['pawL', 'pawR'] as const) {
      const gap = subtract(bones[paw].position, bones.head.position)
      expect(length(gap)).toBeGreaterThan(70)
    }
  })
  it('el elevador mira hacia abajo, a la axila del lado que no se estira', () => {
    const { bones } = at('levator-scapulae-stretch', 0.5)
    const face = rotate([0, 0, 1], bones.head.rotation)
    expect(face[1]).toBeLessThan(-0.45)
    expect(face[0]).toBeGreaterThan(0.35)
  })
  it('sentado, gira el pecho sin mover pelvis ni piernas', () => {
    const id = 'seated-thoracic-rotation'
    expect(Math.abs(yaw(id, 0.5, 'chest'))).toBeGreaterThan(35)
    for (const name of ['pelvis', 'shinL', 'footR'] as const) {
      expect(
        spread(track((step) => at(id, step).bones[name].position)),
      ).toBeLessThan(1)
    }
  })
  it('la respiración cuadrada tiene cuatro partes iguales', () => {
    const breath = (step: number) => at('box-breathing', step).pose.breath
    expect(breath(0)).toBeLessThan(0.05)
    expect(breath(0.27)).toBeGreaterThan(0.95)
    expect(breath(0.48)).toBeGreaterThan(0.95)
    expect(breath(0.77)).toBeLessThan(0.05)
    expect(breath(0.98)).toBeLessThan(0.05)
  })
  it('apretar la pelota acerca las rodillas', () => {
    const gap = (step: number) => {
      const { shinL, shinR } = at('adductor-squeeze-isometric', step).bones
      return shinL.position[0] - shinR.position[0]
    }
    expect(gap(0) - gap(0.5)).toBeGreaterThan(5)
    // Pelota de 17 y rodillas de 12,5: siempre en contacto, algo apretada.
    expect(gap(0)).toBeLessThan(62)
    expect(gap(0.5)).toBeLessThan(57)
    expect(gap(0.5)).toBeGreaterThan(48)
  })
})

describe('en el suelo', () => {
  const lying = ['open-book', 'open-book-rotation', 'thoracic-windmill']
  it.each(lying)('%s: abre el pecho con rodillas y pelvis quietas', (id) => {
    for (const step of steps) {
      const { shinL, shinR } = at(id, step).bones
      expect(length(subtract(shinL.position, shinR.position))).toBeLessThan(34)
    }
    for (const name of ['pelvis', 'shinL', 'shinR'] as const) {
      expect(
        spread(track((step) => at(id, step).bones[name].position)),
      ).toBeLessThan(1)
    }
    // De mirar al frente a mirar al techo, con el brazo al otro lado.
    const { chest, pawL } = at(id, 0.5).bones
    expect(rotate([0, 0, 1], chest.rotation)[1]).toBeGreaterThan(0.8)
    expect(pawL.position[2]).toBeLessThan(-70)
    expect(pawL.position[1]).toBeLessThan(45)
  })
  it('el windmill pasa la mano por encima de la cabeza', () => {
    const reach = (id: string) =>
      Math.min(...track((step) => at(id, step).bones.pawL.position[0]))
    expect(reach('thoracic-windmill')).toBeLessThan(reach('open-book') - 40)
  })
  it('en el dormilón el codo no se despega y el antebrazo baja', () => {
    const id = 'sleeper-stretch'
    expect(spread(bone(id, 'forearmR'))).toBeLessThan(2)
    const height = bone(id, 'pawR').map(([, y]) => y)
    expect(Math.max(...height) - Math.min(...height)).toBeGreaterThan(12)
    for (const step of steps) {
      const { pawL, pawR } = at(id, step).bones
      expect(length(subtract(pawL.position, pawR.position))).toBeLessThan(24)
    }
  })
  it('boca abajo pasa por Y, T y W', () => {
    const shape = (step: number) => {
      const { pawL, upperArmL } = at('prone-y-t-w', step).bones
      const [x, , z] = subtract(pawL.position, upperArmL.position)
      return { x, z }
    }
    const [y, t] = [shape(0.2), shape(0.47)]
    expect(y.z).toBeGreaterThan(50)
    expect(y.x).toBeGreaterThan(40)
    expect(Math.abs(t.z)).toBeLessThan(15)
    expect(t.x).toBeGreaterThan(80)
    expect(elbow('prone-y-t-w', 0.74, 'L')).toBeGreaterThan(70)
  })
  it('la rotación en prono deja el codo quieto y sube la mano', () => {
    const id = 'prone-external-rotation'
    expect(spread(bone(id, 'forearmR'))).toBeLessThan(3)
    const height = bone(id, 'pawR').map(([, y]) => y)
    expect(Math.max(...height) - Math.min(...height)).toBeGreaterThan(35)
  })
  it('el piriforme cruza el tobillo sobre la otra rodilla y abre la cadera', () => {
    for (const step of steps) {
      const { footR, shinL, shinR, thighL } = at(
        'piriformis-stretch',
        step,
      ).bones
      expect(length(subtract(footR.position, shinL.position))).toBeLessThan(32)
      expect(shinR.position[0]).toBeLessThan(-38)
      expect(thighL.position[1]).toBeLessThan(40)
    }
  })
})

describe('cadera y piernas', () => {
  const height = (id: string, name: 'shinL' | 'shinR') =>
    track((step) => at(id, step).bones[name].position[1])
  const range = (values: readonly number[]) =>
    Math.max(...values) - Math.min(...values)

  it('la elevación 90/90 sube la rodilla de atrás sin manos', () => {
    const id = 'hip-90-90-lift-off'
    expect(range(height(id, 'shinR'))).toBeGreaterThan(8)
    expect(range(height(id, 'shinL'))).toBeLessThan(2)
    for (const step of steps) {
      expect(at(id, step).bones.pawL.position[1]).toBeGreaterThan(40)
    }
  })
  it('su variante apoya las manos y sube la de delante', () => {
    const id = 'ninety-ninety-hip-lift-off'
    expect(range(height(id, 'shinL'))).toBeGreaterThan(8)
    expect(range(height(id, 'shinR'))).toBeLessThan(2)
    for (const step of steps) {
      const { pawL, pawR } = at(id, step).bones
      expect(Math.max(pawL.position[1], pawR.position[1])).toBeLessThan(12)
    }
  })
  it('el balanceo de aductores deja la pierna de lado estirada', () => {
    const id = 'adductor-rock-back'
    for (const step of steps) {
      expect(knee(id, step, 'R')).toBeLessThan(25)
      expect(at(id, step).bones.footR.position[0]).toBeLessThan(-95)
    }
    expect(
      range(track((step) => at(id, step).bones.pelvis.position[2])),
    ).toBeGreaterThan(30)
  })
  it.each([
    ['cossack-squat', 0.25],
    ['lateral-lunge-shift', 0.5],
  ])('%s: dobla una rodilla y la otra queda estirada', (id, peak) => {
    expect(knee(id, peak, 'R')).toBeGreaterThan(70)
    expect(knee(id, peak, 'L')).toBeLessThan(25)
  })
  it.each(['cossack-squat', 'lateral-lunge-shift', 'lateral-band-walk'])(
    '%s: la rodilla sigue al pie',
    (id) => {
      for (const step of steps) {
        const { shinR, footR, thighR } = at(id, step).bones
        const share =
          (shinR.position[1] - footR.position[1]) /
          (thighR.position[1] - footR.position[1])
        const line =
          footR.position[0] + (thighR.position[0] - footR.position[0]) * share
        expect(shinR.position[0]).toBeLessThan(line + 2)
      }
    },
  )
  it('el CAR de cadera sube, abre y va atrás con la pelvis quieta', () => {
    const id = 'hip-cars'
    const path = track((step) => {
      const { shinR, thighR } = at(id, step).bones
      return subtract(shinR.position, thighR.position)
    })
    expect(Math.max(...path.map(([, , z]) => z))).toBeGreaterThan(45)
    expect(Math.min(...path.map(([x]) => x))).toBeLessThan(-45)
    expect(Math.min(...path.map(([, , z]) => z))).toBeLessThan(-25)
    expect(
      spread(track((step) => at(id, step).bones.pelvis.position)),
    ).toBeLessThan(6)
  })
  it.each(['copenhagen-plank-short-lever', 'copenhagen-adduction-long-lever'])(
    '%s: sube la cadera hasta alinear el cuerpo',
    (id) => {
      expect(
        range(track((step) => at(id, step).bones.pelvis.position[1])),
      ).toBeGreaterThan(8)
      const { chest, pelvis, shinL } = at(id, 0.5).bones
      const share =
        (pelvis.position[0] - chest.position[0]) /
        (shinL.position[0] - chest.position[0])
      const line =
        chest.position[1] + (shinL.position[1] - chest.position[1]) * share
      expect(Math.abs(pelvis.position[1] - line)).toBeLessThan(12)
    },
  )
  it('el paseo con banda no junta ni arrastra los pies', () => {
    const id = 'lateral-band-walk'
    let highest = 0
    for (const step of steps) {
      const { footL, footR } = at(id, step).bones
      expect(footL.position[0] - footR.position[0]).toBeGreaterThan(44)
      highest = Math.max(highest, footR.position[1])
    }
    expect(highest).toBeGreaterThan(18)
  })
})

describe('dinámicos de lado', () => {
  it('el salto lateral fija sobre una sola pierna a cada lado', () => {
    const id = 'lateral-bound-stick'
    for (const [step, stand, free] of [
      [0.13, 'footR', 'footL'],
      [0.63, 'footL', 'footR'],
    ] as const) {
      const { bones } = at(id, step)
      expect(bones[stand].position[1]).toBeLessThan(14)
      expect(bones[free].position[1]).toBeGreaterThan(28)
    }
    const air = at(id, 0.38).bones
    expect(air.footL.position[1]).toBeGreaterThan(20)
    expect(air.footR.position[1]).toBeGreaterThan(20)
  })
  it('el desplazamiento lateral no cruza los pies y frena con el de fuera', () => {
    const id = 'lateral-shuffle-brake'
    for (const step of steps) {
      const { footL, footR } = at(id, step).bones
      expect(footL.position[0] - footR.position[0]).toBeGreaterThan(34)
    }
    const { pelvis, footR } = at(id, 0.55).bones
    expect(footR.position[0]).toBeLessThan(pelvis.position[0] - 40)
    expect(knee(id, 0.55, 'R')).toBeGreaterThan(30)
  })
  it.each(['shadow-swing-progression', 'practice-swing-progression'])(
    '%s: el segundo golpe tiene más recorrido',
    (id) => {
      const arc = (from: number, to: number) => {
        const values = Array.from({ length: 24 }, (_, i) =>
          yaw(id, from + ((to - from) * i) / 24, 'chest'),
        )
        return Math.max(...values) - Math.min(...values)
      }
      expect(arc(0.5, 1)).toBeGreaterThan(arc(0, 0.5) + 25)
    },
  )
  it('en el swing las dos manos van juntas', () => {
    for (const step of steps) {
      const { pawL, pawR } = at('practice-swing-progression', step).bones
      expect(length(subtract(pawL.position, pawR.position))).toBeLessThan(18)
    }
  })
})

describe('flecos de la fase 4', () => {
  it('en la excéntrica de muñeca la otra mano ayuda a subir y suelta', () => {
    const gap = (step: number) => {
      const { pawL, pawR } = at('eccentric-wrist-extension', step).bones
      return length(subtract(pawL.position, pawR.position))
    }
    for (const step of [0.02, 0.1, 0.2]) expect(gap(step)).toBeLessThan(26)
    for (const step of [0.4, 0.6, 0.85]) expect(gap(step)).toBeGreaterThan(60)
  })
  it('con el rulo, los glúteos se quedan en el suelo', () => {
    for (const step of steps) {
      const { pelvis, chest } = at('foam-roller-thoracic', step).bones
      expect(pelvis.position[1]).toBeLessThan(33)
      expect(chest.position[1]).toBeGreaterThan(44)
    }
  })
  it('al volver a subir al cajón los pies no lo atraviesan', () => {
    for (let step = 0; step < 200; step += 1) {
      const { footL, footR } = at('drop-landing-stick', step / 200).bones
      for (const { position, rotation } of [footL, footR]) {
        for (const [y, z] of [
          [-13, -8],
          [-13, 18],
        ]) {
          const sole = rotate([0, y!, z!], rotation)
          const [height, ahead] = [position[1] + sole[1], position[2] + sole[2]]
          if (ahead < -24 && ahead > -124) {
            expect(height, `en ${step / 200}`).toBeGreaterThan(36)
          }
        }
      }
    }
  })
})

describe('lo que toca, toca', () => {
  /** Un punto en coordenadas de un hueso. */
  const inside = (id: string, step: number, name: 'chest') => {
    const { bones } = at(id, step)
    const [x, y, z, w] = bones[name].rotation
    return (point: Vec3) =>
      rotate(subtract(point, bones[name].position), [0 - x, 0 - y, 0 - z, w])
  }
  /** Lo más bajo del cráneo. */
  const skull = (id: string, step: number) => {
    const { head } = at(id, step).bones
    return head.position[1] + rotate([0, 45, 0], head.rotation)[1] - 39
  }

  it.each(['cossack-squat', 'lateral-lunge-shift'])(
    '%s: las manos quedan delante del pecho',
    (id) => {
      for (const step of steps) {
        const local = inside(id, step, 'chest')
        for (const paw of ['pawL', 'pawR'] as const) {
          const [x, y, z] = local(at(id, step).bones[paw].position)
          const depth = Math.hypot(x / 33, (y - 18) / 31, z / 26)
          expect(depth).toBeGreaterThan(1.25)
        }
      }
    },
  )
  it('la mano que ayuda en la excéntrica rodea la mesa', () => {
    for (let step = 0; step < 200; step += 1) {
      const { pawL } = at('eccentric-wrist-extension', step / 200).bones
      const [x, y, z] = pawL.position
      const overTable = Math.abs(x) < 52 && z > -10 && z < 76
      if (overTable) expect(y, `en ${step / 200}`).toBeGreaterThan(159)
    }
  })
  it('en la Copenhague corta la rodilla descansa sobre el banco', () => {
    for (const step of steps) {
      const { shinL } = at('copenhagen-plank-short-lever', step).bones
      const gap = shinL.position[1] - 12.5 - 94
      expect(gap).toBeGreaterThan(-4)
      expect(gap).toBeLessThan(12)
    }
  })
  it('en prono el brazo se apoya en la camilla hasta el codo', () => {
    for (const step of steps) {
      const { forearmR } = at('prone-external-rotation', step).bones
      const gap = forearmR.position[1] - 10.5 - 74
      expect(Math.abs(gap)).toBeLessThan(5)
    }
  })
  it('Y-T-W no levanta la cabeza', () => {
    const start = skull('prone-y-t-w', 0)
    for (const step of steps) {
      expect(skull('prone-y-t-w', step)).toBeLessThan(start + 4)
    }
  })
  it('el piriforme deja la cabeza en el suelo', () => {
    for (const step of steps) {
      expect(skull('piriformis-stretch', step)).toBeLessThan(5)
    }
  })
  it('el balanceo de aductores no levanta la rodilla de apoyo', () => {
    for (const step of steps) {
      expect(
        at('adductor-rock-back', step).bones.shinL.position[1],
      ).toBeLessThan(16)
    }
  })
  it('el libro abierto en rotación llega al suelo', () => {
    expect(at('open-book-rotation', 0.54).bones.pawL.position[1]).toBeLessThan(
      18,
    )
  })
  it('la eversión isométrica no mueve el pie', () => {
    const turn = track((step) => {
      const { footR } = at('ankle-eversion-isometric', step).bones
      return rotate([0, 0, 20], footR.rotation)
    })
    expect(spread(turn)).toBeLessThan(0.1)
  })
  it('al volver del frenado el pie se levanta, no patina', () => {
    const id = 'lateral-shuffle-brake'
    for (let step = 136; step < 200; step += 1) {
      const [now, next] = [step, step + 1].map(
        (n) => at(id, (n % 200) / 200).bones.footR.position,
      )
      // Apoyado del todo; al despegar o posarse sí avanza.
      if (now![1] < 13.5 && next![1] < 13.5) {
        expect(Math.abs(next![0] - now![0])).toBeLessThan(1)
      }
    }
  })
  it('el CAR de cadera no arrastra el pie', () => {
    const id = 'hip-cars'
    for (const step of steps) {
      const [now, next] = [step, step + 0.02].map(
        (n) => at(id, n % 1).bones.footR.position,
      )
      if (now![1] < 16) expect(length(subtract(next!, now!))).toBeLessThan(2)
    }
  })
})
