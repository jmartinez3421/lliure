import { act, render } from '@testing-library/react'
import { MotionConfig } from 'framer-motion'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { WolfRig } from '@/components/mascot/WolfRig'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { breathFullness, sampleClip } from '@/components/mascot/interpolate'
import {
  WOLF_EXPRESSIONS,
  type JointName,
  type WolfAnimationClip,
} from '@/components/mascot/pose-types'
import { NEUTRAL } from '@/components/mascot/poses'
import {
  GROUND_Y,
  JOINT_LIMITS,
  grounded,
  solveSkeleton,
} from '@/components/mascot/skeleton'

const VIEWS = ['side', 'front'] as const

describe('esqueleto', () => {
  it.each(VIEWS)('en reposo está de pie y apoyado (%s)', (view) => {
    const { bones, bounds } = solveSkeleton(NEUTRAL[view], view)
    expect(bones.head.y).toBeLessThan(bones.pelvis.y)
    expect(bones.footL.y).toBeGreaterThan(bones.pelvis.y)
    expect(bounds.bottom).toBeCloseTo(GROUND_Y, 0)
  })

  it('de perfil, flexionar lleva brazo, muslo y tronco hacia delante', () => {
    const rest = solveSkeleton(NEUTRAL.side, 'side').bones
    const flexed = solveSkeleton(
      { ...NEUTRAL.side, shoulderR: 90, hipR: 90, spineRot: 40 },
      'side',
    ).bones
    expect(flexed.pawR.x).toBeGreaterThan(rest.pawR.x + 50)
    expect(flexed.shinR.x).toBeGreaterThan(rest.shinR.x + 40)
    expect(flexed.head.x).toBeGreaterThan(rest.head.x + 20)
  })

  it('de perfil, la rodilla lleva el pie hacia atrás y el codo la mano hacia delante', () => {
    const rest = solveSkeleton(NEUTRAL.side, 'side').bones
    const bent = solveSkeleton(
      { ...NEUTRAL.side, kneeR: 90, elbowR: 90 },
      'side',
    ).bones
    expect(bent.footR.x).toBeLessThan(rest.footR.x - 40)
    expect(bent.pawR.x).toBeGreaterThan(rest.pawR.x + 30)
  })

  it('de frente, separar brazos y piernas es simétrico', () => {
    const { bones } = solveSkeleton(
      { ...NEUTRAL.front, shoulderL: 60, shoulderR: 60, hipL: 30, hipR: 30 },
      'front',
    )
    const center = NEUTRAL.front.pelvisX
    expect(bones.pawL.x - center).toBeCloseTo(center - bones.pawR.x)
    expect(bones.footL.x - center).toBeCloseTo(center - bones.footR.x)
    expect(bones.pawL.x).toBeGreaterThan(center + 60)
  })

  it('apoya cualquier pose en el suelo, también tumbado', () => {
    for (const pelvisRot of [-90, 0, 45, 90]) {
      const pose = grounded({ pelvisRot, hipL: 40, kneeL: 80 }, 'side')
      expect(solveSkeleton(pose, 'side').bounds.bottom).toBeCloseTo(GROUND_Y, 1)
    }
  })
})

const clip: WolfAnimationClip = {
  id: 'prueba',
  view: 'side',
  cycleDurationMs: 1000,
  highlightJoints: [],
  keyframes: [
    { at: 0, joints: { hipR: 0 }, expression: 'focused' },
    { at: 0.5, joints: { hipR: 80 } },
    { at: 0.75, joints: { hipR: 40, headRot: 10 }, expression: 'effort' },
  ],
}

describe('interpolación', () => {
  it('pasa exacta por cada fotograma y a medio camino entre ellos', () => {
    expect(sampleClip(clip, 0).joints.hipR).toBe(0)
    expect(sampleClip(clip, 0.25).joints.hipR).toBeCloseTo(40)
    expect(sampleClip(clip, 0.5).joints.hipR).toBe(80)
  })

  it('cierra el ciclo sin saltos', () => {
    expect(sampleClip(clip, 0.875).joints.hipR).toBeCloseTo(20)
    expect(sampleClip(clip, 0.9999).joints.hipR).toBeCloseTo(0, 1)
    expect(sampleClip(clip, 1.5).joints.hipR).toBe(80)
  })

  it('sin bucle se queda en el último fotograma', () => {
    expect(sampleClip({ ...clip, loop: false }, 3).joints.hipR).toBe(40)
  })

  it('completa con la pose neutra y mantiene la expresión anterior', () => {
    const frame = sampleClip(clip, 0.5)
    expect(frame.joints.pelvisY).toBe(NEUTRAL.side.pelvisY)
    expect(frame.joints.headRot).toBe(0)
    expect(frame.expression).toBe('focused')
    expect(sampleClip(clip, 0.8).expression).toBe('effort')
  })

  it('convierte la fase de respiración en aire en el pecho', () => {
    expect(breathFullness('inhale', 0)).toBe(0)
    expect(breathFullness('inhale', 1)).toBe(1)
    expect(breathFullness('hold-in', 0.4)).toBe(1)
    expect(breathFullness('exhale', 0)).toBe(1)
    expect(breathFullness('exhale', 1)).toBe(0)
    expect(breathFullness('hold-out', 0.9)).toBe(0)
    expect(breathFullness('inhale', 7)).toBe(1)
  })
})

describe('animaciones', () => {
  it('están las siete del plan', () => {
    expect(WOLF_CLIPS.map((item) => item.id).sort()).toEqual([
      'floki-breathe-cycle',
      'floki-celebrate-howl',
      'floki-idle-rebel',
      'floki-idle-tired',
      'floki-meditate-lotus',
      'floki-rest-supine',
      'floki-tap-wink',
    ])
  })

  it.each([...WOLF_CLIPS])(
    '$id: tiempos en orden, ángulos posibles y siempre dentro del escenario',
    (item) => {
      const times = item.keyframes.map((frame) => frame.at)
      expect(times[0]).toBe(0)
      expect(times).toEqual([...new Set(times)].sort((a, b) => a - b))
      expect(times.at(-1)).toBeLessThanOrEqual(1)
      for (let step = 0; step <= 40; step += 1) {
        const { joints } = sampleClip({ ...item, loop: false }, step / 40)
        for (const [name, [min, max]] of Object.entries(
          JOINT_LIMITS[item.view],
        )) {
          const value = joints[name as JointName]
          expect(value, name).toBeGreaterThanOrEqual(min)
          expect(value, name).toBeLessThanOrEqual(max)
        }
        const { bounds } = solveSkeleton(joints, item.view)
        expect(bounds.left).toBeGreaterThanOrEqual(0)
        expect(bounds.right).toBeLessThanOrEqual(400)
        expect(bounds.top).toBeGreaterThanOrEqual(0)
        expect(bounds.bottom).toBeLessThanOrEqual(GROUND_Y + 3)
      }
    },
  )
})

describe('WolfRig', () => {
  it.each(VIEWS)('dibuja todas las expresiones y accesorios (%s)', (view) => {
    for (const expression of WOLF_EXPRESSIONS) {
      const { container, unmount } = render(
        <WolfRig
          view={view}
          joints={NEUTRAL[view]}
          expression={expression}
          highlight={['hips', 'neck']}
          outfit={{
            neck: 'red-bandana',
            head: 'blizzard-goggles',
            aura: 'aurora-aura',
            mat: 'golden-mat',
          }}
        />,
      )
      expect(container.innerHTML).not.toMatch(/NaN|undefined/)
      expect(
        container.querySelector(`[data-expression="${expression}"]`),
      ).not.toBeNull()
      expect(container.querySelectorAll('[data-accessory]')).toHaveLength(4)
      unmount()
    }
  })

  it('es decorativo salvo que se le dé nombre', () => {
    const { container, rerender } = render(
      <WolfRig view="side" joints={NEUTRAL.side} />,
    )
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    rerender(<WolfRig view="side" joints={NEUTRAL.side} label="Floki" />)
    expect(svg).toHaveAttribute('role', 'img')
    expect(svg).toHaveAccessibleName('Floki')
  })

  it('el espejo invierte la figura con el mismo dibujo', () => {
    const { container } = render(
      <WolfRig view="side" joints={NEUTRAL.side} mirror />,
    )
    expect(container.querySelector('[data-mirror]')).toHaveAttribute(
      'transform',
      'translate(400 0) scale(-1 1)',
    )
  })
})

describe('WolfAnimation', () => {
  let frames: FrameRequestCallback[] = []
  const thigh = (container: HTMLElement) =>
    container.querySelector('[data-bone="thighR"]')!.getAttribute('transform')
  const tick = (ms: number) =>
    act(() => {
      for (const frame of frames.splice(0)) frame(ms)
    })

  beforeEach(() => {
    frames = []
    // Límite del entorno: el reloj de animación se avanza a mano.
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', () => {
      frames = []
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('mueve los huesos y cambia de expresión con el reloj', () => {
    const { container } = render(<WolfAnimation clip={clip} />)
    const start = thigh(container)
    tick(0)
    tick(500)
    expect(thigh(container)).not.toBe(start)
    tick(800)
    expect(container.querySelector('[data-expression="effort"]')).not.toBeNull()
  })

  it('con movimiento reducido muestra una pose quieta', () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <WolfAnimation clip={{ ...clip, stillAt: 0.5 }} />
      </MotionConfig>,
    )
    expect(frames).toHaveLength(0)
    const still = render(
      <WolfRig view="side" joints={sampleClip(clip, 0.5).joints} />,
    )
    expect(thigh(container)).toBe(thigh(still.container))
  })

  it('en pausa no pide fotogramas y al desmontar deja de hacerlo', () => {
    const paused = render(<WolfAnimation clip={clip} paused />)
    expect(frames).toHaveLength(0)
    paused.unmount()
    const running = render(<WolfAnimation clip={clip} />)
    expect(frames).toHaveLength(1)
    running.unmount()
    expect(frames).toHaveLength(0)
  })

  it('puede seguir un progreso externo en lugar del reloj', () => {
    const { container, rerender } = render(
      <WolfAnimation clip={clip} progress={0} />,
    )
    const start = thigh(container)
    rerender(<WolfAnimation clip={clip} progress={0.5} />)
    expect(thigh(container)).not.toBe(start)
    expect(frames).toHaveLength(0)
  })

  it('avisa una sola vez al terminar si no es un bucle', () => {
    const onEnd = vi.fn()
    render(<WolfAnimation clip={{ ...clip, loop: false }} onEnd={onEnd} />)
    tick(0)
    tick(999)
    expect(onEnd).not.toHaveBeenCalled()
    tick(1001)
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(frames).toHaveLength(0)
  })
})
