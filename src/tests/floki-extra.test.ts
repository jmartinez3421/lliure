import { describe, expect, it } from 'vitest'
import { exerciseClips } from '@/content/animations'
import { swapStance } from '@/content/animations/build'
import {
  chairStance,
  halfKneelingStance,
  ninetyStance,
  sideLyingStance,
  uprightStance,
} from '@/content/animations/stances'
import { sampleDepth, type Extra, type Stance } from '@/domain/mascot/depth'
import { eyeOf, inFrame } from '@/domain/mascot/framing'
import { rotate, solvePose3d, type Vec3 } from '@/domain/mascot/pose3d'
import type { WolfAnimationClip } from '@/domain/mascot/types'
import { depthIssues } from '@/domain/mascot/validate3d'

const at = (id: string, progress: number) => {
  const clip = exerciseClips.find((item) => item.id === id)!
  const { pose } = sampleDepth(clip, progress)!
  return { pose, ...solvePose3d(pose) }
}
const steps = Array.from({ length: 24 }, (_, i) => i / 24)

describe('lo que el perfil no puede contar', () => {
  it('los círculos de tobillo dan la vuelta entera sin mover la rodilla', () => {
    const tips = steps.map((step) => {
      const { bones } = at('ankle-circle', step)
      return rotate([0, 0, 20], bones.footR.rotation)
    })
    const range = (axis: 0 | 1) =>
      Math.max(...tips.map((tip) => tip[axis])) -
      Math.min(...tips.map((tip) => tip[axis]))
    expect(range(0)).toBeGreaterThan(8)
    expect(range(1)).toBeGreaterThan(12)
    const knees = steps.map(
      (step) => at('ankle-circle', step).bones.shinR.position,
    )
    for (const axis of [0, 1, 2] as const) {
      const values = knees.map((knee) => knee[axis])
      expect(Math.max(...values) - Math.min(...values)).toBeLessThan(5)
    }
  })

  it('el toe yoga levanta primero solo el gordo y luego los demás', () => {
    const early = at('toe-yoga', 0.35).pose
    expect(early.bigToes!.R).toBeGreaterThan(35)
    expect(early.toes!.R).toBeLessThan(5)
    const late = at('toe-yoga', 0.8).pose
    expect(late.bigToes!.R).toBeLessThan(5)
    expect(late.toes!.R).toBeGreaterThan(25)
  })

  it.each(['single-leg-balance-reach', 'single-leg-balance-y-reach'])(
    '%s: la pierna libre también sale hacia el lado',
    (id) => {
      const lateral = steps.map((step) => at(id, step).bones.footL.position[0])
      expect(Math.max(...lateral)).toBeGreaterThan(45)
      expect(Math.min(...lateral)).toBeLessThan(25)
    },
  )

  it.each(['knee-to-wall', 'ankle-knee-to-wall', 'ankle-dorsiflexion-rock'])(
    '%s: el pie no gira hacia fuera y la rodilla va en su línea',
    (id) => {
      for (const step of steps) {
        const { bones } = at(id, step)
        const toe = rotate([0, 0, 1], bones.footR.rotation)
        expect(Math.abs(toe[0])).toBeLessThan(0.08)
        const drift = bones.shinR.position[0] - bones.footR.position[0]
        expect(Math.abs(drift)).toBeLessThan(5)
      }
    },
  )
})

/** Un ejercicio ya convertido, con otro añadido. */
const withExtra = (extra: Extra) => {
  const clip = exerciseClips.find(({ id }) => id === 'heel-walk')!
  if (clip.depth?.kind !== 'profile') throw new Error('no es de perfil')
  const { pose } = sampleDepth(
    { ...clip, depth: { ...clip.depth, extra: () => extra } },
    0,
  )!
  return { pose, ...solvePose3d(pose) }
}

describe('manos y pies respecto al cuerpo', () => {
  it('una mano puesta en la cabeza la sigue cuando gira', () => {
    const hands = { R: { on: 'head', to: [-20, 20, -8] } } as const
    for (const twist of [0, 40]) {
      const { bones, misses } = withExtra({ hands, chest: [0, twist, 0] })
      const { position, rotation } = bones.head
      const offset = rotate([-20, 20, -8], rotation)
      for (const axis of [0, 1, 2] as const) {
        expect(bones.pawR.position[axis]).toBeCloseTo(
          position[axis] + offset[axis],
          0,
        )
      }
      expect(misses.armR).toBeLessThan(1)
    }
  })
  it('`roll` le da la vuelta a la mano sin mover el brazo', () => {
    const plain = withExtra({}).bones
    const rolled = withExtra({ roll: { L: 180, R: 180 } }).bones
    for (const paw of ['pawL', 'pawR'] as const) {
      const palm = rotate([0, 0, -1], plain[paw].rotation)
      const turned = rotate([0, 0, -1], rolled[paw].rotation)
      palm.forEach((n, axis) => expect(turned[axis]).toBeCloseTo(0 - n, 3))
      expect(rolled[paw].position).toEqual(plain[paw].position)
    }
  })
  it('en espejo, el mismo `roll` gira cada mano hacia su lado', () => {
    const { bones } = withExtra({ roll: { L: 90, R: 90 } })
    const [left, right] = (['pawL', 'pawR'] as const).map((paw) =>
      rotate([0, 0, -1], bones[paw].rotation),
    )
    expect(left![0]).toBeCloseTo(0 - right![0], 1)
    expect(Math.abs(left![0])).toBeGreaterThan(0.9)
  })
  it('la pelvis gira sobre su eje', () => {
    const { bones } = withExtra({ pelvis: [0, 90, 0] })
    expect(rotate([0, 0, 1], bones.pelvis.rotation)[0]).toBeGreaterThan(0.95)
  })
})

describe('cadera y rodilla', () => {
  it('el hip airplane abre y cierra la cadera con el pie quieto', () => {
    const tilt = steps.map((step) => {
      const { bones } = at('hip-airplane', step)
      return bones.thighL.position[1] - bones.thighR.position[1]
    })
    expect(Math.max(...tilt)).toBeGreaterThan(10)
    expect(Math.min(...tilt)).toBeLessThan(-5)
    const foot = steps.map(
      (step) => at('hip-airplane', step).bones.footR.position,
    )
    for (const axis of [0, 1, 2] as const) {
      const values = foot.map((point) => point[axis])
      expect(Math.max(...values) - Math.min(...values)).toBeLessThan(1)
    }
  })

  it.each([
    'step-down-slow',
    'deceleration-step-down',
    'split-squat-isometric',
    'spanish-squat-isometric',
    'adductor-sumo-stretch',
    'deep-squat-pry',
    'snap-down-to-stick',
    'drop-landing-stick',
  ])('%s: la rodilla que trabaja no cae hacia dentro', (id) => {
    for (const step of steps) {
      const { thighR, shinR, footR } = at(id, step).bones
      // Donde estaría la rodilla en línea recta de la cadera al tobillo.
      const share =
        (shinR.position[1] - footR.position[1]) /
        (thighR.position[1] - footR.position[1])
      const line =
        footR.position[0] + (thighR.position[0] - footR.position[0]) * share
      expect(shinR.position[0]).toBeLessThan(line + 2)
    }
  })
})

/** Distancia de una mano a un hueso del tronco. */
const apart = (id: string, step: number, hand: 'pawL' | 'pawR') => {
  const { bones } = at(id, step)
  const [x, y, z] = bones[hand].position
  const near = (bone: 'head' | 'chest' | 'spine') => {
    const [a, b, c] = bones[bone].position
    return Math.hypot(x - a, y - b, z - c)
  }
  return near
}

describe('columna y respiración', () => {
  it('en cuadrupedia, el brazo pasa por debajo y luego mira al techo', () => {
    const id = 'thoracic-rotation-quadruped'
    const under = at(id, 0).bones
    expect(under.pawR.position[0]).toBeGreaterThan(20)
    expect(under.upperArmR.position[1]).toBeLessThan(
      under.upperArmL.position[1] - 10,
    )
    const open = at(id, 0.55).bones
    expect(open.pawR.position[1]).toBeGreaterThan(
      open.upperArmL.position[1] + 80,
    )
  })
  it('a cuatro apoyos, el codo sube con la mano en la nuca', () => {
    const id = 'quadruped-thoracic-rotation'
    const [shut, open] = [at(id, 0).bones, at(id, 0.5).bones]
    expect(open.forearmR.position[1]).toBeGreaterThan(
      shut.forearmR.position[1] + 50,
    )
    for (const step of steps) {
      expect(apart(id, step, 'pawR')('head')).toBeLessThan(55)
    }
  })
  it.each(['bench-thoracic-extension', 'foam-roller-thoracic'])(
    '%s: las manos sostienen la cabeza',
    (id) => {
      for (const step of steps) {
        expect(apart(id, step, 'pawL')('head')).toBeLessThan(55)
        expect(apart(id, step, 'pawR')('head')).toBeLessThan(55)
      }
    },
  )
  it('el dead bug alterna las dos piernas', () => {
    for (const foot of ['footL', 'footR'] as const) {
      const heights = steps.map(
        (step) => at('dead-bug-breathing', step).bones[foot].position[1],
      )
      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(30)
    }
  })
  it('las respiraciones llevan las manos al cuerpo', () => {
    expect(apart('breathing-360', 0, 'pawL')('chest')).toBeLessThan(40)
    expect(apart('breathing-360', 0, 'pawR')('spine')).toBeLessThan(40)
    for (const hand of ['pawL', 'pawR'] as const) {
      expect(apart('90-90-breathing', 0, hand)('spine')).toBeLessThan(40)
    }
  })
})

describe('hombro', () => {
  it('el face pull acaba con los codos abiertos y altos', () => {
    const { bones } = at('band-face-pull', 0.5)
    expect(0 - bones.forearmR.position[0]).toBeGreaterThan(60)
    expect(bones.forearmR.position[1]).toBeGreaterThan(
      bones.upperArmR.position[1] - 12,
    )
  })
  it.each(['wall-slide', 'wall-angel'])(
    '%s: codos y muñecas no se separan de la pared',
    (id) => {
      for (const step of steps) {
        const { bones } = at(id, step)
        expect(bones.forearmL.position[2]).toBeLessThan(-14)
        expect(bones.pawL.position[2]).toBeLessThan(-18)
      }
    },
  )
  it.each([
    ['scapular-push-up', 10],
    ['serratus-press-up', 10],
    ['scapular-pull-up', 10],
  ])('%s: se mueve la escápula con los codos rectos', (id, travel) => {
    for (const step of steps) {
      const { pose, bones } = at(id, step)
      for (const side of ['L', 'R'] as const) {
        const [x, y, z] = pose.arms[side].target
        const [a, b, c] = bones[`upperArm${side}`].position
        // El brazo entero mide 90.
        expect(Math.hypot(x - a, y - b, z - c)).toBeGreaterThan(84.5)
      }
    }
    const heights = steps.map((step) => at(id, step).bones.chest.position[1])
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(travel)
  })
  it('la Y boca abajo abre los brazos en diagonal', () => {
    const { bones } = at('prone-y-raise', 0.5)
    expect(bones.pawL.position[0]).toBeGreaterThan(65)
    expect(bones.pawL.position[2]).toBeGreaterThan(
      bones.upperArmL.position[2] + 45,
    )
  })
})

describe('muñeca, cuello y cargas', () => {
  it.each(['wrist-flexor-stretch', 'wrist-extensor-stretch'])(
    '%s: la otra mano sujeta la que se estira',
    (id) => {
      for (const step of steps) {
        const { pawL, pawR } = at(id, step).bones
        const gap = pawL.position.map((n, axis) => n - pawR.position[axis]!)
        expect(Math.hypot(...gap)).toBeLessThan(22)
      }
    },
  )
  it('los flexores se estiran con la palma arriba y los extensores, abajo', () => {
    // Con los dedos hacia el suelo: palma al frente o hacia el cuerpo.
    const palm = (id: string) =>
      rotate([0, 0, -1], at(id, 0.5).bones.pawR.rotation)[2]
    expect(palm('wrist-flexor-stretch')).toBeGreaterThan(0.7)
    expect(palm('wrist-extensor-stretch')).toBeLessThan(-0.7)
  })
  it('los isométricos de cuello van a la frente, un lado, la nuca y el otro', () => {
    const spot = (step: number, hand: 'pawL' | 'pawR') => {
      const { bones } = at('neck-isometric-four-way', step)
      return bones[hand].position.map((n, i) => n - bones.head.position[i]!)
    }
    expect(spot(0.1, 'pawR')[2]).toBeGreaterThan(24)
    expect(spot(0.36, 'pawR')[0]).toBeLessThan(-28)
    expect(spot(0.62, 'pawR')[2]).toBeLessThan(-20)
    expect(spot(0.86, 'pawL')[0]).toBeGreaterThan(28)
  })
  it.each(['grip-carry', 'farmer-carry'])(
    '%s: los pesos no atraviesan las piernas',
    (id) => {
      for (const step of steps) {
        const { bones } = at(id, step)
        expect(bones.pawL.position[0]).toBeGreaterThan(38)
      }
    },
  )
})

describe('dinámicos', () => {
  it('el cambio de dirección frena y baja antes de girar', () => {
    const track = steps.map((step) => {
      const { bones } = at('change-of-direction-brake-step', step)
      const [x, , z] = rotate([0, 0, 1], bones.pelvis.rotation)
      return {
        yaw: (Math.atan2(x, z) * 180) / Math.PI,
        height: bones.pelvis.position[1],
      }
    })
    const lowest = track.reduce(
      (best, item, index) => (item.height < track[best]!.height ? index : best),
      0,
    )
    const turned = track.findIndex(({ yaw }) => yaw > 45)
    expect(track[0]!.height - track[lowest]!.height).toBeGreaterThan(18)
    expect(turned).toBeGreaterThan(lowest)
  })
  it('las patadas suben de altura poco a poco', () => {
    const height = (from: number, to: number) =>
      Math.max(
        ...steps
          .filter((step) => step >= from && step < to)
          .map(
            (step) =>
              at('shadow-kick-progression', step).bones.footR.position[1],
          ),
      )
    expect(height(0.5, 1)).toBeGreaterThan(height(0, 0.5) + 20)
  })
})

describe('la palma mira a donde toca', () => {
  const palm = (id: string, step: number, paw: 'pawL' | 'pawR') => {
    const { bones } = at(id, step)
    const facing = rotate([0, 0, -1], bones[paw].rotation)
    /** Cuánto apunta a un sentido de ese hueso, de -1 a 1. */
    return (bone: 'pelvis' | 'spine' | 'head', way: Vec3) => {
      const to = rotate(way, bones[bone].rotation)
      return facing[0] * to[0] + facing[1] * to[1] + facing[2] * to[2]
    }
  }
  it('en los isométricos de cuello empuja la palma', () => {
    const id = 'neck-isometric-four-way'
    expect(palm(id, 0.1, 'pawR')('head', [0, 0, -1])).toBeGreaterThan(0.6)
    expect(palm(id, 0.36, 'pawR')('head', [1, 0, 0])).toBeGreaterThan(0.6)
    expect(palm(id, 0.6, 'pawR')('head', [0, 0, 1])).toBeGreaterThan(0.6)
    expect(palm(id, 0.86, 'pawL')('head', [-1, 0, 0])).toBeGreaterThan(0.6)
  })
  it.each([
    'half-kneeling-hip-flexor-glute-squeeze',
    'split-squat-isometric',
    'terminal-knee-extension',
    'hip-airplane',
  ])('%s: las manos se apoyan en la cadera', (id) => {
    for (const step of steps) {
      expect(palm(id, step, 'pawL')('pelvis', [-1, 0, 0])).toBeGreaterThan(0.5)
      expect(palm(id, step, 'pawR')('pelvis', [1, 0, 0])).toBeGreaterThan(0.5)
    }
  })
  it.each(['90-90-breathing', 'deep-neck-flexor-hold'])(
    '%s: las palmas descansan en el abdomen',
    (id) => {
      for (const paw of ['pawL', 'pawR'] as const) {
        expect(palm(id, 0.5, paw)('spine', [0, 0, -1])).toBeGreaterThan(0.6)
      }
    },
  )
  it('la mano de la nuca la toca con la palma', () => {
    const id = 'quadruped-thoracic-rotation'
    expect(palm(id, 0.5, 'pawR')('head', [0, 0, 1])).toBeGreaterThan(0.5)
  })
  it.each(['wall-slide', 'wall-angel', 'scapular-pull-up'])(
    '%s: las palmas miran al frente',
    (id) => {
      for (const paw of ['pawL', 'pawR'] as const) {
        expect(palm(id, 0.5, paw)('pelvis', [0, 0, 1])).toBeGreaterThan(0.6)
      }
    },
  )
})

describe('posturas escritas en 3D', () => {
  const clipOf = (...stances: Stance[]): WolfAnimationClip => ({
    ...exerciseClips.find(({ id }) => id === 'hip-90-90-switch')!,
    scene: [],
    rig: undefined,
    depth: {
      kind: 'own',
      camera: { azimuth: 0, polar: 78, focus: 100, size: 380 },
      stances,
    },
  })
  const solve = (clip: WolfAnimationClip, progress = 0) => {
    const { pose } = sampleDepth(clip, progress)!
    return { pose, ...solvePose3d(pose) }
  }

  it.each([
    ['sentado', chairStance],
    ['tumbado de lado', sideLyingStance],
    ['medio arrodillado', halfKneelingStance],
    ['90/90', ninetyStance],
    ['de pie', uprightStance],
  ])('%s: la postura base es posible', (_, base) => {
    expect(depthIssues(clipOf(base()))).toEqual([])
  })

  it('una mano pegada a la cabeza la sigue también aquí', () => {
    const arm = { on: 'head', to: [-20, 30, -38], bend: [-1, 0, 0] } as const
    const base = uprightStance()
    const at = (twist: number) =>
      solve(
        clipOf({
          ...base,
          chest: [0, twist, 0],
          arms: { ...base.arms, R: arm },
        }),
      ).bones
    for (const twist of [0, 40]) {
      const { head, pawR } = at(twist)
      const offset = rotate(arm.to, head.rotation)
      offset.forEach((n, axis) =>
        expect(pawR.position[axis]).toBeCloseTo(head.position[axis]! + n, 0),
      )
    }
  })

  it('las palmas y el codo recto también valen', () => {
    const base = uprightStance()
    const { bones } = solve(
      clipOf({
        ...base,
        palms: { L: { to: [0, 1, 0] }, R: { to: [0, 1, 0] } },
        arms: {
          L: { to: [30, 200, 40], bend: [0, -1, 0], straight: true },
          R: { to: [-30, 200, 40], bend: [0, -1, 0], straight: true },
        },
      }),
    )
    expect(rotate([0, 0, -1], bones.pawL.rotation)[1]).toBeGreaterThan(0.9)
    expect(bones.pawL.position[2]).toBeGreaterThan(80)
  })

  it('la muñeca doblada y una palma que aparece a mitad también cuentan', () => {
    const base = uprightStance()
    const palms = { L: { to: [0, 0, 1] } } as const
    const palm = (clip: WolfAnimationClip, progress: number) =>
      rotate([0, 0, -1], solve(clip, progress).bones.pawL.rotation)
    const late = clipOf(base, { ...base, at: 0.5, palms })
    expect(palm(late, 0.5)[2]).toBeGreaterThan(0.8)
    // Sin salto al llegar.
    expect(Math.abs(palm(late, 0.499)[2] - palm(late, 0.5)[2])).toBeLessThan(
      0.1,
    )
    const flexed = clipOf({ ...base, bent: { L: [60, 0] } })
    const fingers = (clip: WolfAnimationClip) =>
      rotate([0, -1, 0], solve(clip).bones.pawL.rotation)
    expect(
      Math.abs(fingers(flexed)[1] - fingers(clipOf(base))[1]),
    ).toBeGreaterThan(0.3)
  })

  it('avisa si una mano cambia de hueso entre posturas', () => {
    const base = uprightStance()
    const held = {
      ...base,
      at: 0.5,
      arms: {
        ...base.arms,
        R: { on: 'head', to: [-52, 34, 6], bend: [-1, 0, 0] } as const,
      },
    }
    expect(depthIssues(clipOf(base, held))).toContain(
      'armR cambia de referencia entre posturas',
    )
  })

  it('cambiar de lado cambia también dedos, puños, orejas y palmas', () => {
    const swapped = swapStance(
      {
        ...uprightStance(),
        toes: { L: 1, R: 2 },
        grip: { L: 3, R: 4 },
        ears: [5, 6],
        roll: { L: 7, R: 8 },
        bent: { L: [9, 1] },
        palms: { L: { to: [1, 0, 0] } },
      },
      0.5,
    )
    expect(swapped).toMatchObject({
      toes: { L: 2, R: 1 },
      grip: { L: 4, R: 3 },
      ears: [6, 5],
      roll: { L: 8, R: 7 },
      bent: { R: [9, 1] },
      palms: { R: { to: [-1, 0, 0] } },
    })
  })
})

describe('encuadre', () => {
  const camera = { azimuth: 0, polar: 90, focus: 100, size: 200 }
  it('mira desde donde se le dice', () => {
    const { eye, target } = eyeOf(camera)
    expect(target).toEqual([0, 100, 0])
    expect(eye[1]).toBeCloseTo(100)
    expect(eye[2]).toBeGreaterThan(300)
  })
  it('sabe qué se ve y qué queda fuera', () => {
    expect(inFrame([0, 100, 0], camera)).toBe(true)
    expect(inFrame([90, 180, 0], camera)).toBe(true)
    expect(inFrame([130, 100, 0], camera)).toBe(false)
    expect(inFrame([0, 230, 0], camera)).toBe(false)
  })
})
