import { describe, expect, it } from 'vitest'
import {
  buildBreathingTimeline,
  buildMeditationTimeline,
  buildTimerTimeline,
  segmentAt,
  type MeditationSpec,
} from '@/domain/wellness/timeline'
import {
  elapsedAt,
  finish,
  pause,
  restore,
  resume,
  start,
  wellnessLogFromRun,
} from '@/domain/wellness/player'
import { breathAt } from '@/domain/wellness/breath'
import type { WellnessConfig } from '@/domain/wellness/types'

const spec: MeditationSpec = {
  intro: [
    { id: 'i1', seconds: 15 },
    { id: 'i2', seconds: 15 },
  ],
  core: [
    { cue: 'a', weight: 1, minSeconds: 20, anchors: ['a1', 'a2'] },
    { cue: 'b', weight: 2, minSeconds: 20 },
    { cue: 'c', weight: 1, minSeconds: 40, anchors: ['c1'] },
  ],
  outro: [
    { id: 'o1', seconds: 20 },
    { id: 'o2', seconds: 15 },
  ],
}

describe('línea temporal de meditación', () => {
  it.each([150, 180, 300, 600, 900, 1200])(
    'dura exactamente %i s, sin huecos ni solapes',
    (target) => {
      const { totalMs, segments } = buildMeditationTimeline(spec, target)
      expect(totalMs).toBe(target * 1000)
      let cursor = 0
      for (const segment of segments) {
        expect(segment.startMs).toBe(cursor)
        expect(segment.durationMs).toBeGreaterThan(0)
        cursor += segment.durationMs
      }
      expect(cursor).toBe(totalMs)
    },
  )

  it('intro y cierre no cambian con la duración', () => {
    for (const target of [180, 1200]) {
      const { segments, totalMs } = buildMeditationTimeline(spec, target)
      expect(segments[0]).toMatchObject({ cue: 'i1', durationMs: 15_000 })
      expect(segments.at(-1)).toMatchObject({
        cue: 'o2',
        startMs: totalMs - 15_000,
      })
    }
  })

  it('reparte el núcleo por peso, respetando los mínimos', () => {
    const blocks = (target: number) => {
      const { segments, totalMs } = buildMeditationTimeline(spec, target)
      const at = (cue: string) =>
        segments.find((segment) => segment.cue === cue)!.startMs / 1000
      return [
        at('b') - at('a'),
        at('c') - at('b'),
        totalMs / 1000 - 35 - at('c'),
      ]
    }
    // 600 − 30 − 35 = 535 s de núcleo.
    const [a, b, c] = blocks(600)
    expect(b! / a!).toBeCloseTo(2, 1)
    expect(c! / a!).toBeCloseTo(1, 1)
    // 150 − 65 = 85 s: «c» se queda en su mínimo de 40.
    expect(blocks(150)[2]).toBe(40)
  })

  it('solo recuerda algo cuando el silencio es largo, y nunca pasa de un minuto', () => {
    const cues = (target: number) =>
      buildMeditationTimeline(spec, target).segments.map((item) => item.cue)
    expect(cues(180)).not.toContain('a1')
    expect(cues(600)).toContain('a1')
    const long = buildMeditationTimeline(spec, 1200).segments
    const a = long.findIndex((item) => item.cue === 'a')
    const b = long.findIndex((item) => item.cue === 'b')
    for (const item of long.slice(a, b)) {
      expect(item.durationMs).toBeLessThanOrEqual(60_000)
    }
  })

  it('suena al empezar, al cambiar de bloque y al terminar', () => {
    const { segments, endBell } = buildMeditationTimeline(spec, 300)
    expect(
      segments.filter((segment) => segment.bell).map((segment) => segment.cue),
    ).toEqual(['i1', 'a', 'b', 'c', 'o1'])
    expect(endBell).toBe(true)
  })

  it('rechaza una duración en la que no cabe', () => {
    expect(() => buildMeditationTimeline(spec, 100)).toThrow()
  })
})

const SIGH = [
  { phase: 'inhale', seconds: 2.5 },
  { phase: 'inhale-top', seconds: 1 },
  { phase: 'exhale', seconds: 6 },
] as const

describe('línea temporal de respiración', () => {
  it('hace ciclos enteros, lo más cerca posible de lo pedido', () => {
    const { segments, totalMs, cycles } = buildBreathingTimeline(SIGH, 60)
    expect(cycles).toBe(6)
    expect(segments).toHaveLength(18)
    expect(totalMs).toBe(6 * 9_500)
    expect(segments.at(-1)).toMatchObject({ phase: 'exhale', cycle: 5 })
  })

  it('siempre hay al menos un ciclo y se omiten las fases de 0 s', () => {
    const { segments } = buildBreathingTimeline(
      [
        { phase: 'inhale', seconds: 4 },
        { phase: 'hold-in', seconds: 0 },
        { phase: 'exhale', seconds: 8 },
      ],
      1,
    )
    expect(segments.map((item) => item.phase)).toEqual(['inhale', 'exhale'])
  })

  it('convierte cada fase en aire, con el segundo sorbo arriba del todo', () => {
    const { segments } = buildBreathingTimeline(SIGH, 60)
    const at = (ms: number) => breathAt(segments, ms)
    expect(at(0)).toBe(0)
    expect(at(2_499)).toBeCloseTo(0.8, 1)
    expect(at(3_499)).toBeCloseTo(1, 1)
    expect(at(6_500)).toBeCloseTo(0.5, 1)
    expect(at(9_499)).toBeCloseTo(0, 1)
  })
})

describe('temporizador libre', () => {
  it('pone campanas en los intervalos, sin repetir la del final', () => {
    const { segments, totalMs } = buildTimerTimeline(10 * 60, 5)
    expect(totalMs).toBe(600_000)
    expect(segments.map((item) => item.startMs)).toEqual([0, 300_000])
    expect(segments.every((item) => item.bell)).toBe(true)
  })

  it('sin intervalos solo suena al empezar y al acabar', () => {
    expect(buildTimerTimeline(60).segments).toHaveLength(1)
    expect(buildTimerTimeline(7 * 60, 5).segments).toHaveLength(2)
  })
})

it('encuentra el tramo actual por tiempo', () => {
  const { segments } = buildTimerTimeline(600, 5)
  expect(segmentAt(segments, 0)).toBe(0)
  expect(segmentAt(segments, 299_999)).toBe(0)
  expect(segmentAt(segments, 300_000)).toBe(1)
  expect(segmentAt(segments, 9_999_999)).toBe(1)
})

const config: WellnessConfig = {
  sessionId: 'w1',
  kind: 'meditation',
  slug: 'body-scan',
  seconds: 300,
}

describe('reloj de la práctica', () => {
  it('cuenta por marcas de tiempo y no avanza en pausa', () => {
    let run = start(1_000)
    expect(elapsedAt(run, 6_000)).toBe(5_000)
    run = pause(run, 6_000)
    expect(elapsedAt(run, 60_000)).toBe(5_000)
    run = resume(run, 60_000)
    expect(elapsedAt(run, 62_000)).toBe(7_000)
    expect(pause(pause(run, 62_000), 90_000)).toEqual(pause(run, 62_000))
    expect(elapsedAt(finish(run, 63_000), 99_000)).toBe(8_000)
  })

  it('un reloj que retrocede no resta tiempo', () => {
    expect(elapsedAt(start(5_000), 1_000)).toBe(0)
  })

  it('al volver tras un cierre queda en pausa donde estaba', () => {
    const run = restore({
      config,
      startedAt: '',
      elapsedMs: 90_000,
    })
    expect(run.status).toBe('paused')
    expect(elapsedAt(run, 1_000_000)).toBe(90_000)
  })
})

describe('registro', () => {
  const log = (elapsedMs: number, completed = false) =>
    wellnessLogFromRun({
      config,
      startedAt: '2026-11-01T20:00:00.000Z',
      now: '2026-11-01T20:05:00.000Z',
      elapsedMs,
      completed,
    })

  it('guarda lo practicado, completo o parcial', () => {
    expect(log(300_000, true)).toEqual({
      id: 'w1',
      kind: 'meditation',
      slug: 'body-scan',
      startedAt: '2026-11-01T20:00:00.000Z',
      completedAt: '2026-11-01T20:05:00.000Z',
      minutes: 5,
      completed: true,
    })
    expect(log(100_000)).toMatchObject({ minutes: 2, completed: false })
    expect(log(100_000)?.completedAt).toBeUndefined()
  })

  it('no guarda pruebas de unos segundos, salvo que se completen', () => {
    expect(log(20_000)).toBeUndefined()
    expect(log(9_500, true)?.minutes).toBe(1)
  })
})
