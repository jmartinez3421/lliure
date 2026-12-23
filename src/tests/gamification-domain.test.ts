import { describe, expect, it } from 'vitest'
import { en } from '@/app/i18n/locales/en'
import {
  ACHIEVEMENTS,
  ARMORY,
  LEVEL_TITLES,
  MAX_LEVEL,
  MAX_SHIELDS,
  QUESTS,
  crystalBalance,
  dailyQuests,
  equippedItems,
  gamificationSummary,
  isFullSession,
  levelForXp,
  ownedItems,
  planClaim,
  planEquip,
  planPurchase,
  protectedStreak,
  sessionXp,
  xpByDay,
  type GamificationEvent,
} from '@/domain/gamification'
import type {
  CompletedSessionItem,
  SessionLog,
  SkippedReason,
} from '@/domain/session/types'
import type { WellnessSessionLog } from '@/domain/wellness/types'
import { calmLogs } from '@/domain/wellness/logs'

/** Fecha local a mediodía, para no depender de la zona horaria. */
const at = (day: number, hour = 12) => new Date(2026, 10, day, hour)

function item(
  seconds: number,
  options: {
    skipped?: SkippedReason | true
    exerciseId?: string
    sets?: number
  } = {},
): CompletedSessionItem {
  const skipped = options.skipped !== undefined
  return {
    exerciseId: options.exerciseId ?? 'hip-90-90',
    prescription: {
      mode: 'duration',
      sets: options.sets ?? 1,
      value: 60,
      unit: 'seconds',
      perSide: false,
    },
    completedSets: skipped ? 0 : 1,
    skipped,
    completedSeconds: skipped ? 0 : seconds,
    status: skipped ? 'skipped' : 'completed',
    skippedReason:
      typeof options.skipped === 'string' ? options.skipped : undefined,
  }
}

let sequence = 0
function session(
  date: Date,
  items: CompletedSessionItem[],
  extra: Partial<SessionLog> = {},
): SessionLog {
  sequence += 1
  return {
    id: `s${sequence}`,
    startedAt: date.toISOString(),
    completedAt: date.toISOString(),
    plannedItems: [],
    completedItems: items,
    completionConfidence: 'exact',
    ...extra,
  }
}

function calm(date: Date, minutes: number): WellnessSessionLog {
  sequence += 1
  return {
    id: `c${sequence}`,
    kind: 'breathing',
    slug: 'box',
    startedAt: date.toISOString(),
    completedAt: date.toISOString(),
    minutes,
    completed: true,
  }
}

const NONE = { sessions: [], calm: [], events: [] }

describe('XP', () => {
  it('da 10 XP por minuto realmente ejecutado y 10 por no saltar nada', () => {
    expect(sessionXp(session(at(1), [item(600)]))).toBe(110)
  })

  it('no cuenta lo saltado ni da el bonus', () => {
    expect(
      sessionXp(session(at(1), [item(300), item(300, { skipped: 'time' })])),
    ).toBe(50)
  })

  it('parar por dolor o dificultad no quita el bonus', () => {
    for (const reason of ['pain', 'too-hard'] as const) {
      const log = session(at(1), [item(300), item(300, { skipped: reason })])
      expect(isFullSession(log)).toBe(true)
      expect(sessionXp(log)).toBe(60)
    }
  })

  it('una serie sin terminar no es una sesión completa', () => {
    expect(isFullSession(session(at(1), [item(300, { sets: 3 })]))).toBe(false)
  })

  it('los registros antiguos no reciben un bonus que no se puede comprobar', () => {
    expect(
      sessionXp(
        session(at(1), [item(600)], { completionConfidence: 'legacy-assumed' }),
      ),
    ).toBe(100)
  })

  it('una sesión vacía o sin terminar no da nada', () => {
    expect(sessionXp(session(at(1), []))).toBe(0)
    expect(sessionXp(session(at(1), [item(0, { skipped: true })]))).toBe(0)
    expect(
      sessionXp(session(at(1), [item(600)], { completedAt: undefined })),
    ).toBe(0)
  })

  it('limita la sesión a una hora: más volumen no da más XP', () => {
    expect(sessionXp(session(at(1), [item(3 * 3600)]))).toBe(610)
  })

  it('suma un 25 % el día que hay movimiento y Calma', () => {
    const days = xpByDay([session(at(1), [item(600)])], [calm(at(1, 20), 5)])
    expect(days.get('2026-11-01')).toEqual({
      movement: 110,
      calm: 50,
      balance: 40,
      total: 200,
    })
    expect(
      xpByDay([session(at(1), [item(600)])], [calm(at(2), 5)]).get('2026-11-01')
        ?.balance,
    ).toBe(0)
  })
})

describe('Calma', () => {
  it('unifica la respiración actual y descarta la que no llegó a un ciclo', () => {
    const base = {
      mode: 'box' as const,
      custom: false,
      startedAt: at(1).toISOString(),
      minutes: 1,
      cyclesPlanned: 4,
    }
    const logs = calmLogs(
      [
        { ...base, id: 'b1', cyclesCompleted: 0, completed: false },
        { ...base, id: 'b2', cyclesCompleted: 2, completed: false },
      ],
      [calm(at(1), 5)],
    )
    expect(logs.map((log) => log.kind)).toEqual(['breathing', 'breathing'])
    expect(logs[0]).toMatchObject({ id: 'b2', slug: 'box', minutes: 1 })
  })
})

describe('niveles', () => {
  it('empieza en el nivel 1 y sube al llegar a cada umbral', () => {
    expect(levelForXp(0)).toMatchObject({ level: 1, current: 0, target: 100 })
    expect(levelForXp(99).level).toBe(1)
    expect(levelForXp(100)).toMatchObject({ level: 2, current: 0, target: 150 })
    expect(levelForXp(260)).toMatchObject({ level: 3, current: 10 })
  })

  it('se detiene en el nivel 20 con la barra llena', () => {
    const top = levelForXp(1_000_000)
    expect(top.level).toBe(MAX_LEVEL)
    expect(top.current).toBe(top.target)
    expect(levelForXp(10_450).level).toBe(20)
    expect(levelForXp(10_449).level).toBe(19)
  })

  it('cambia de título cada cuatro niveles', () => {
    expect(levelForXp(0).titleKey).toBe('gamification.levels.stray-pup')
    expect(levelForXp(1_000_000).titleKey).toBe(
      'gamification.levels.lliure-spirit',
    )
    expect(LEVEL_TITLES).toHaveLength(5)
  })

  it('no falla con XP inválida', () => {
    expect(levelForXp(-5).level).toBe(1)
    expect(levelForXp(Number.NaN).level).toBe(1)
  })
})

const days = (...list: number[]) =>
  list.map((day) => `2026-11-${String(day).padStart(2, '0')}`)

describe('racha protegida', () => {
  it('cuenta días seguidos y no castiga que hoy aún no haya práctica', () => {
    expect(protectedStreak(days(1, 2, 3), [], at(3))).toMatchObject({
      days: 3,
      best: 3,
      activeToday: true,
    })
    expect(protectedStreak(days(1, 2, 3), [], at(4))).toMatchObject({
      days: 3,
      activeToday: false,
      shieldUsedYesterday: false,
    })
  })

  it('el escudo inicial cubre un día suelto', () => {
    expect(protectedStreak(days(1, 2, 4), [], at(4))).toMatchObject({
      days: 3,
      shields: 0,
    })
    expect(protectedStreak(days(1, 2), [], at(4))).toMatchObject({
      days: 2,
      shields: 0,
      shieldUsedYesterday: true,
    })
  })

  it('sin escudos la racha vuelve a empezar y conserva la mejor', () => {
    expect(protectedStreak(days(1, 2, 5), [], at(5))).toMatchObject({
      days: 1,
      best: 2,
    })
    expect(protectedStreak(days(1, 2), [], at(9)).days).toBe(0)
  })

  it('una compra recarga, sin pasar del máximo ni salvar el pasado', () => {
    expect(protectedStreak(days(1), days(1, 1, 1), at(1)).shields).toBe(
      MAX_SHIELDS,
    )
    expect(protectedStreak(days(1, 2), days(5), at(5))).toMatchObject({
      days: 0,
      shields: 1,
    })
  })

  it('no gasta escudos cuando no hay racha que salvar', () => {
    expect(protectedStreak(days(1), days(8), at(20)).shields).toBe(1)
  })

  it('sin historial empieza con un escudo y cuenta los comprados', () => {
    expect(protectedStreak([], [], at(1))).toEqual({
      days: 0,
      best: 0,
      shields: 1,
      activeToday: false,
      shieldUsedYesterday: false,
    })
    expect(protectedStreak([], days(1), at(1)).shields).toBe(2)
  })

  it('ignora fechas futuras y cruza cambios de hora y de mes', () => {
    expect(protectedStreak(days(1, 9), [], at(1)).days).toBe(1)
    const october = ['2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26']
    expect(protectedStreak(october, [], new Date(2026, 9, 26, 1)).days).toBe(4)
  })
})

describe('misiones del día', () => {
  it('son tres, distintas y siempre las mismas para una fecha', () => {
    const first = dailyQuests('2026-11-01', [], [])
    expect(first).toEqual(dailyQuests('2026-11-01', [], []))
    expect(new Set(first.map((quest) => quest.id)).size).toBe(3)
    expect(first.every((quest) => quest.current === 0)).toBe(true)
  })

  it('varían de un día a otro y usan todo el catálogo', () => {
    const seen = new Set<string>()
    for (let day = 1; day <= 60; day += 1) {
      const key = `2026-${day <= 30 ? '11' : '12'}-${String(((day - 1) % 30) + 1).padStart(2, '0')}`
      for (const quest of dailyQuests(key, [], [])) seen.add(quest.id)
    }
    expect(seen.size).toBe(QUESTS.length)
  })

  it('solo cuentan lo hecho ese día y no pasan del objetivo', () => {
    const sessions = [
      session(at(1), [item(1200)], { usefulness: 4 }),
      session(at(2), [item(1200)]),
    ]
    const quests = dailyQuests('2026-11-01', sessions, [calm(at(1), 30)])
    for (const quest of quests) {
      expect(quest.current).toBeLessThanOrEqual(quest.target)
      expect(quest.current).toBeGreaterThan(0)
    }
    expect(
      dailyQuests('2026-11-03', sessions, [calm(at(1), 30)]).every(
        (quest) => quest.current === 0,
      ),
    ).toBe(true)
  })
})

describe('cristales', () => {
  const done = [
    session(
      at(1),
      ['a', 'b', 'c', 'd', 'e'].map((exerciseId) => item(240, { exerciseId })),
      { usefulness: 4 },
    ),
  ]
  const summaryOf = (events: GamificationEvent[], now = at(1)) =>
    gamificationSummary({
      sessions: done,
      calm: [calm(at(1), 10)],
      events,
      now,
      regionsOf: () => ['hip-adductors'],
    })

  it('una misión completada se recoge una sola vez', () => {
    const quest = summaryOf([]).quests[0]!
    expect(quest.status).toBe('claimable')
    const event = planClaim('2026-11-01', quest, at(1).toISOString())!
    expect(event.id).toBe(`quest:2026-11-01:${quest.id}`)
    const after = summaryOf([event])
    expect(after.crystals).toBe(quest.reward)
    expect(after.quests[0]!.status).toBe('claimed')
    expect(
      planClaim('2026-11-01', after.quests[0]!, at(1).toISOString()),
    ).toBeUndefined()
  })

  it('una misión en curso no se puede recoger', () => {
    const quest = gamificationSummary({
      ...NONE,
      now: at(1),
      regionsOf: () => [],
    }).quests[0]!
    expect(quest.status).toBe('active')
    expect(planClaim('2026-11-01', quest, '')).toBeUndefined()
  })

  it('un registro dañado no rompe el saldo ni lo deja negativo', () => {
    const quest = (id: string, crystals: number): GamificationEvent => ({
      id,
      kind: 'quest',
      at: '',
      crystals,
    })
    expect(
      crystalBalance([quest('a', 10), quest('b', Number.NaN), quest('c', -50)]),
    ).toBe(10)
    expect(
      crystalBalance([
        { id: 'p', kind: 'purchase', at: '', itemId: 'aurora-aura', cost: 200 },
      ]),
    ).toBe(0)
  })
})

describe('armería', () => {
  const rich: GamificationEvent = {
    id: 'q',
    kind: 'quest',
    at: '',
    crystals: 1000,
  }
  const buy = (itemId: string, events: GamificationEvent[], shields = 0) =>
    planPurchase({
      itemId,
      events,
      shields,
      at: at(1).toISOString(),
      purchaseId: 'n1',
    })

  it('compra, descuenta y no vende dos veces el mismo accesorio', () => {
    const result = buy('red-bandana', [rich])
    if (!result.ok) throw new Error(result.reasonKey)
    const events = [rich, result.event]
    expect(crystalBalance(events)).toBe(1000 - 60)
    expect(ownedItems(events)).toEqual(['red-bandana'])
    expect(buy('red-bandana', events)).toEqual({
      ok: false,
      reasonKey: 'gamification.armory.error.owned',
    })
  })

  it('explica por qué no se puede comprar', () => {
    expect(buy('red-bandana', [])).toEqual({
      ok: false,
      reasonKey: 'gamification.armory.error.crystals',
    })
    expect(buy('frost-shield', [rich], MAX_SHIELDS)).toEqual({
      ok: false,
      reasonKey: 'gamification.armory.error.shieldsFull',
    })
    expect(buy('no-existe', [rich])).toEqual({
      ok: false,
      reasonKey: 'gamification.armory.error.unknown',
    })
  })

  it('los escudos se pueden recargar más de una vez', () => {
    const result = buy('frost-shield', [rich], 1)
    expect(result.ok && result.event.id).toBe('purchase:frost-shield:n1')
  })

  it('equipa solo lo comprado, uno por hueco, y se puede quitar', () => {
    const owned = (itemId: string): GamificationEvent => ({
      id: `purchase:${itemId}`,
      kind: 'purchase',
      at: '',
      itemId,
      cost: 1,
    })
    expect(planEquip('head', 'rebel-headband', [], '')).toBeUndefined()
    // Un accesorio de cabeza no va en el cuello.
    expect(
      planEquip('neck', 'rebel-headband', [owned('rebel-headband')], ''),
    ).toBeUndefined()

    const events = [owned('rebel-headband'), owned('blizzard-goggles')]
    const first = planEquip('head', 'rebel-headband', events, '')!
    const second = planEquip('head', 'blizzard-goggles', events, '')!
    expect(first.id).toBe(second.id)
    expect(equippedItems([...events, second])).toEqual({
      head: 'blizzard-goggles',
    })
    const off = planEquip('head', undefined, events, '')!
    expect(equippedItems([...events, off])).toEqual({})
  })
})

describe('insignias', () => {
  const summary = (sessions: SessionLog[], logs: WellnessSessionLog[] = []) =>
    gamificationSummary({
      sessions,
      calm: logs,
      events: [],
      now: at(28),
      regionsOf: (id) => (id === 'hip-90-90' ? ['hip-adductors'] : ['neck']),
    })
  const unlocked = (result: ReturnType<typeof summary>) =>
    result.achievements.filter((entry) => entry.unlocked).map((e) => e.id)

  it('ofrece al menos 18, con ids únicos y ninguna regalada', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(18)
    expect(new Set(ACHIEVEMENTS.map((entry) => entry.id)).size).toBe(
      ACHIEVEMENTS.length,
    )
    expect(unlocked(summary([]))).toEqual([])
  })

  it('desbloquea por historial real y recalcula al borrar', () => {
    expect(unlocked(summary([session(at(1), [item(300)])]))).toContain(
      'first-howl',
    )
    expect(
      unlocked(summary([session(at(1), [item(0, { skipped: true })])])),
    ).toEqual([])
  })

  it('siete días seguidos, treinta de cadera y diez de equilibrio', () => {
    const list = Array.from({ length: 10 }, (_, index) => index + 1)
    const result = unlocked(
      summary(
        list.map((day) => session(at(day), [item(60), item(60), item(60)])),
        list.map((day) => calm(at(day), 6)),
      ),
    )
    expect(result).toEqual(
      expect.arrayContaining([
        'streak-7',
        'free-hips',
        'total-balance',
        'sigh-master',
        'ice-mind',
      ]),
    )
    expect(result).not.toContain('streak-30')
  })
})

describe('resumen', () => {
  it('un usuario nuevo parte de cero, con tres misiones', () => {
    const result = gamificationSummary({
      ...NONE,
      now: at(1),
      regionsOf: () => [],
    })
    expect(result).toMatchObject({ xp: 0, crystals: 0, owned: [] })
    expect(result.level.level).toBe(1)
    expect(result.quests).toHaveLength(3)
  })

  it('unos segundos sueltos no mantienen la racha', () => {
    const result = gamificationSummary({
      ...NONE,
      sessions: [session(at(1), [item(5)])],
      now: at(1),
      regionsOf: () => [],
    })
    expect(result.streak.days).toBe(0)
  })
})

it('todas las claves i18n del catálogo de juego existen', () => {
  const read = (key: string) =>
    key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        en,
      )
  const keys = [
    ...LEVEL_TITLES,
    ...QUESTS.map((quest) => quest.titleKey),
    ...ACHIEVEMENTS.flatMap((entry) => [entry.titleKey, entry.descriptionKey]),
    ...ARMORY.map((entry) => entry.nameKey),
  ]
  for (const key of keys) expect(read(key), key).toBeTypeOf('string')
})
