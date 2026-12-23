import { describe, expect, it } from 'vitest'
import { ca } from '@/app/i18n/locales/ca'
import { en } from '@/app/i18n/locales/en'
import { es } from '@/app/i18n/locales/es'
import { findProtocol } from '@/content/wellness'
import { BANNED_PHRASES } from '@/content/validation'
import {
  CALM_SUGGESTIONS,
  FLOKI_TAP_KEYS,
  flokiLine,
  practiceRewards,
  suggestCalm,
  estimatedXp,
  type FlokiContext,
} from '@/domain/gamification'
import type { SessionLog } from '@/domain/session/types'
import type { WellnessSessionLog } from '@/domain/wellness/types'

const base: FlokiContext = {
  date: '2026-11-10',
  hour: 10,
  hurting: false,
  mood: undefined,
  movedToday: false,
  calmToday: false,
  xp: 500,
  streak: {
    days: 1,
    best: 5,
    shields: 1,
    activeToday: false,
    shieldUsedYesterday: false,
  },
}
const line = (change: Partial<FlokiContext> = {}) =>
  flokiLine({ ...base, ...change })
const streak = (change: Partial<FlokiContext['streak']>) => ({
  streak: { ...base.streak, ...change },
})

describe('lo que dice Floki', () => {
  it('con dolor no hay bromas, pase lo que pase', () => {
    expect(
      line({
        hurting: true,
        mood: 'great',
        movedToday: true,
        ...streak({ shieldUsedYesterday: true }),
      }),
    ).toMatchObject({ key: 'floki.line.hurting', tired: false })
  })

  it('cuenta que ayer gastó un escudo, hasta que hoy practiques', () => {
    const shield = streak({ shieldUsedYesterday: true })
    expect(line(shield).key).toBe('floki.line.shield')
    expect(line({ ...shield, movedToday: true }).key).toBe('floki.line.moved')
  })

  it('reconoce lo hecho hoy', () => {
    expect(line({ movedToday: true }).key).toBe('floki.line.moved')
    expect(line({ calmToday: true }).key).toBe('floki.line.calmed')
    expect(line({ movedToday: true, calmToday: true }).key).toBe(
      'floki.line.balance',
    )
  })

  it('se adapta a cómo estás', () => {
    expect(line({ mood: 'drained' })).toEqual({
      key: 'floki.line.drained',
      tired: true,
    })
    expect(line({ mood: 'rusty' }).key).toBe('floki.line.rusty')
    expect(line({ mood: 'great' }).key).toBe('floki.line.great')
  })

  it('presume de racha y recibe sin reproches a quien vuelve', () => {
    expect(line(streak({ days: 4 }))).toMatchObject({
      key: 'floki.line.streak',
      params: { count: 4 },
    })
    expect(line(streak({ days: 0 })).key).toBe('floki.line.back')
    expect(line({ xp: 0, ...streak({ days: 0, best: 0 }) }).key).toBe(
      'floki.line.welcome',
    )
  })

  it('si no hay nada que contar, saluda según la hora y varía por día', () => {
    expect(line({ hour: 8 }).key).toMatch(/^floki\.line\.morning-[12]$/)
    expect(line({ hour: 15 }).key).toMatch(/^floki\.line\.afternoon-[12]$/)
    expect(line({ hour: 23 }).key).toMatch(/^floki\.line\.night-[12]$/)
    const seen = new Set(
      Array.from(
        { length: 20 },
        (_, day) => line({ date: `2026-11-${10 + day}` }).key,
      ),
    )
    expect(seen.size).toBe(2)
  })

  it('todas sus frases existen en los tres idiomas y sin promesas', () => {
    for (const locale of [es, ca, en]) {
      const lines = Object.values(locale.floki.line)
      expect(lines).toHaveLength(17)
      for (const text of lines) {
        expect(text.length).toBeGreaterThan(10)
        for (const phrase of BANNED_PHRASES) {
          expect(text.toLowerCase()).not.toContain(phrase)
        }
      }
      expect(Object.keys(locale.floki.tap)).toHaveLength(FLOKI_TAP_KEYS.length)
    }
  })
})

describe('Calma sugerida', () => {
  const calm = (change: Partial<Parameters<typeof suggestCalm>[0]> = {}) =>
    suggestCalm({ hour: 10, movedToday: false, ...change }).slug

  it('depende del momento', () => {
    expect(calm({ movedToday: true })).toBe('downshift')
    expect(calm({ mood: 'drained' })).toBe('deep-rest')
    expect(calm({ hour: 8 })).toBe('coherence')
    expect(calm({ hour: 14 })).toBe('trench-reset')
    expect(calm({ hour: 19 })).toBe('tundra-clouds')
    expect(calm({ hour: 23 })).toBe('body-scan')
    expect(calm({ hour: 2 })).toBe('body-scan')
  })

  it('coincide con el catálogo y nunca propone retener el aire', () => {
    for (const { slug, minutes } of CALM_SUGGESTIONS) {
      const protocol = findProtocol(slug)!
      expect(protocol, slug).toBeDefined()
      for (const value of minutes) {
        expect(protocol.minutes, slug).toContain(value)
      }
      for (const [locale, name] of [
        [es, protocol.name.es],
        [ca, protocol.name.ca],
        [en, protocol.name.en],
      ] as const) {
        expect(locale.floki.calm[slug].title).toBe(name)
      }
      if (protocol.kind === 'breathing') {
        expect(
          protocol.paces.some((pace) =>
            pace.cycle.some((step) => step.phase.startsWith('hold')),
          ),
        ).toBe(false)
      }
    }
  })
})

const at = (day: number, hour = 12) =>
  new Date(2026, 10, day, hour).toISOString()
const session = (id: string, day: number, minutes: number): SessionLog => ({
  id,
  startedAt: at(day),
  completedAt: at(day),
  plannedItems: [],
  completedItems: [
    {
      exerciseId: 'hip-cars',
      prescription: {
        mode: 'duration',
        sets: 1,
        value: 60,
        unit: 'seconds',
        perSide: false,
      },
      completedSets: 1,
      completedSeconds: minutes * 60,
      skipped: false,
      status: 'completed',
    },
  ],
  completionConfidence: 'exact',
})
const calmLog = (id: string, day: number, minutes: number) =>
  ({
    id,
    kind: 'breathing',
    slug: 'box',
    startedAt: at(day),
    completedAt: at(day),
    minutes,
    completed: true,
  }) satisfies WellnessSessionLog

describe('recompensa de una práctica', () => {
  const rewards = (
    practiceId: string,
    sessions: SessionLog[],
    calm: WellnessSessionLog[] = [],
  ) =>
    practiceRewards({
      practiceId,
      sessions,
      calm,
      events: [],
      now: new Date(2026, 10, 1, 13),
      regionsOf: () => [],
    })

  it('es la diferencia real que deja', () => {
    const result = rewards('s1', [session('s1', 1, 5)])
    expect(result).toMatchObject({
      xp: 60,
      leveledUp: false,
      streak: { days: 1, grew: true },
    })
    expect(result.before).toMatchObject({ level: 1, current: 0 })
    expect(result.after).toMatchObject({ level: 1, current: 60 })
    expect(result.unlocked.map((entry) => entry.id)).toContain('first-howl')
  })

  it('incluye el Bonus Equilibrio que desbloquea', () => {
    // 60 de movimiento + 50 de Calma + 25 % de 110.
    expect(rewards('c1', [session('s1', 1, 5)], [calmLog('c1', 1, 5)]).xp).toBe(
      50 + 28,
    )
  })

  it('avisa al subir de nivel', () => {
    const result = rewards('s1', [session('s1', 1, 10)])
    expect(result.leveledUp).toBe(true)
    expect(result.after.level).toBe(2)
  })

  it('la segunda práctica del día no vuelve a sumar racha ni insignias', () => {
    const result = rewards('s2', [session('s1', 1, 5), session('s2', 1, 5)])
    expect(result.streak).toEqual({ days: 1, grew: false })
    expect(result.unlocked).toEqual([])
  })

  it('una sesión sin nada hecho no premia nada', () => {
    const empty = { ...session('s1', 1, 5), completedItems: [] }
    expect(rewards('s1', [empty])).toMatchObject({ xp: 0, unlocked: [] })
  })

  it('la estimación previa coincide con una sesión completa', () => {
    expect(estimatedXp(10)).toBe(rewards('s1', [session('s1', 1, 10)]).xp)
  })
})
