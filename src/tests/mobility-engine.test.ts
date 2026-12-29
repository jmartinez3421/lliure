import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import type { MobilityTarget } from '@/domain/exercise/mobility'
import type { UserProfile } from '@/domain/profile/types'
import {
  doseOf,
  stretchedOn,
  stretchedSeconds,
} from '@/domain/recommendation/dose'
import { generateRecommendation } from '@/domain/recommendation/engine'
import { THEMES, ZONES } from '@/domain/recommendation/themes'
import type {
  GeneratedRoutine,
  RecommendationInput,
} from '@/domain/recommendation/types'
import { baselineCheckIn } from '@/domain/session/checkin'
import type { DailyCheckIn, SessionLog } from '@/domain/session/types'
import { sport } from './fixtures/training-month'

const catalog = {
  exercises: contentManifest.exercises,
  routines: contentManifest.routines,
}
const byId = new Map(catalog.exercises.map((item) => [item.id, item]))
const DAY = new Date(2026, 9, 9, 18)

type Over = Partial<Omit<RecommendationInput, 'profile' | 'checkIn'>> & {
  profile?: Partial<UserProfile>
  checkIn?: Partial<DailyCheckIn>
}
function recommend({ profile, checkIn, ...rest }: Over = {}) {
  const now = rest.now ?? DAY
  const minutes = profile?.preferredSessionMinutes ?? 15
  return generateRecommendation(
    {
      now,
      checkIn: {
        ...baselineCheckIn({
          id: 'c',
          createdAt: now.toISOString(),
          availableMinutes: minutes,
        }),
        ...checkIn,
      },
      profile: {
        id: 'u',
        sports: [],
        weeklySessions: {},
        trainingDays: [],
        doubleDays: [],
        goals: ['general-mobility'],
        equipment: ['none', 'wall'],
        sensitiveRegions: [],
        preferredSessionMinutes: minutes,
        locale: 'es',
        ...profile,
      },
      ...rest,
    },
    catalog,
  )
}
const itemsOf = (routine: GeneratedRoutine | undefined) =>
  (routine?.items ?? []).flatMap((item) =>
    item.kind === 'exercise' ? [item] : [],
  )
const exercisesOf = (routine: GeneratedRoutine | undefined) =>
  itemsOf(routine).map((item) => byId.get(item.exerciseId)!)
const rolesOf = (routine: GeneratedRoutine | undefined) =>
  exercisesOf(routine).map((item) => item.mobility?.role)

function log(
  id: string,
  routine: GeneratedRoutine | undefined,
  now = DAY,
): SessionLog {
  const items = itemsOf(routine)
  return {
    id,
    startedAt: now.toISOString(),
    plannedItems: items,
    completedItems: items.map((item) => ({
      exerciseId: item.exerciseId,
      prescription: item.prescription,
      completedSets: item.prescription.sets,
      skipped: false,
    })),
  }
}

describe('etiquetas de movilidad', () => {
  const tagged = catalog.exercises.filter((item) => item.mobility)

  it('solo entra lo que moviliza o estira: ni impacto, ni carga, ni duplicados', () => {
    for (const { id, impact, methods, duplicateOf, mobility } of tagged) {
      expect(impact ?? 'none', id).toBe('none')
      expect(duplicateOf, id).toBeUndefined()
      expect(methods, id).not.toContain('eccentric')
      if (mobility?.role === 'stretch') expect(methods, id).toContain('static')
    }
  })

  it('cada zona se puede montar con el suelo y una pared', () => {
    for (const zone of ZONES) {
      const usable = tagged.filter(
        ({ equipment, mobility }) =>
          equipment.every((item) => item === 'none' || item === 'wall') &&
          THEMES[zone].targets.includes(mobility?.targets[0] ?? 'feet'),
      )
      const count = (role: string) =>
        usable.filter(({ mobility }) => mobility?.role === role).length
      expect(count('open'), zone).toBeGreaterThanOrEqual(2)
      expect(count('stretch'), zone).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('movilidad de hoy', () => {
  it('tiene hilo: mover, estirar la zona, usarla y respirar', () => {
    const { primary } = recommend({ focusTheme: 'hips' })
    const roles = rolesOf(primary)
    const order = ['open', 'stretch', 'active', 'breathe']
    const ranks = roles.map((role) => order.indexOf(role ?? ''))
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    expect(roles.at(-1)).toBe('breathe')
    const own = exercisesOf(primary).filter(
      ({ mobility }) =>
        mobility?.role === 'stretch' &&
        THEMES.hips.targets.includes(mobility.targets[0]!),
    )
    expect(own.length).toBeGreaterThanOrEqual(3)
  })

  it('nunca propone cargas ni ejercicios sin etiqueta', () => {
    for (const minutes of [5, 10, 20, 30]) {
      const result = recommend({
        profile: { preferredSessionMinutes: minutes },
      })
      for (const routine of [
        result.primary,
        result.stretch,
        ...result.alternatives,
      ]) {
        expect(rolesOf(routine)).not.toContain(undefined)
      }
    }
  })

  it('la zona del objetivo vuelve 2–4 veces por semana y no dos días seguidos', () => {
    const sessions: SessionLog[] = []
    const themes: (string | undefined)[] = []
    for (let day = 0; day < 28; day += 1) {
      const now = new Date(2026, 9, 5 + day, 18)
      const result = recommend({
        now,
        recentSessions: sessions,
        profile: { goals: ['hip-rotation'], preferredSessionMinutes: 10 },
      })
      themes.push(result.primary?.themeId)
      sessions.push(
        log(`m${day}`, result.primary, now),
        log(`s${day}`, result.stretch, now),
      )
    }
    for (let week = 0; week < 4; week += 1) {
      const hips = themes
        .slice(week * 7, week * 7 + 7)
        .filter((theme) => theme === 'hips').length
      expect(hips).toBeGreaterThanOrEqual(2)
      expect(hips).toBeLessThanOrEqual(4)
    }
    themes.slice(1).forEach((theme, index) => {
      expect(theme).not.toBe(themes[index])
    })
  })

  it('con deporte hoy no mantiene posturas y deja los estiramientos para después', () => {
    const result = recommend({
      profile: { sportProfiles: [sport('running')] },
      checkIn: { nextActivity: { kind: 'running', startsInMinutes: 240 } },
    })
    for (const routine of [result.primary, ...result.alternatives]) {
      expect(rolesOf(routine)).not.toContain('stretch')
    }
    expect(result.stretchAfterSport).toBe(true)
    expect(result.dose).toBeUndefined()
    expect(rolesOf(result.stretch)).toContain('stretch')
  })

  it('de noche es cuerpo entero, sin trabajo activo', () => {
    const { primary } = recommend({ now: new Date(2026, 9, 9, 22) })
    expect(primary?.themeId).toBe('full-body')
    expect(rolesOf(primary)).not.toContain('active')
  })

  it('una zona con dolor no es protagonista ni se estira', () => {
    const result = recommend({
      profile: { goals: ['hip-rotation'], sportProfiles: [sport('general')] },
      checkIn: { pain: 1, painRegions: ['hip-adductors'] },
    })
    expect(result.primary?.themeId).not.toBe('hips')
    for (const routine of [result.primary, result.stretch]) {
      for (const { id, regions, mobility } of exercisesOf(routine)) {
        if (mobility?.role !== 'stretch') continue
        expect(regions, id).not.toContain('hip-adductors')
      }
    }
    expect(itemsOf(result.primary).some((item) => item.note)).toBe(false)
  })

  it('una zona restringida no sale en ninguna sesión', () => {
    const result = recommend({
      profile: { goals: ['shoulder-flexion'] },
      restrictions: [{ id: 'r', region: 'shoulder-scapula', reason: 'x' }],
    })
    for (const routine of [
      result.primary,
      result.stretch,
      ...result.alternatives,
    ]) {
      expect(routine?.themeId).not.toBe('shoulders')
      for (const { regions } of exercisesOf(routine)) {
        expect(regions).not.toContain('shoulder-scapula')
      }
    }
  })

  it('sin material las dos sesiones siguen completas en todas las zonas', () => {
    for (const focusTheme of ZONES) {
      const result = recommend({ focusTheme, profile: { equipment: ['none'] } })
      expect(itemsOf(result.primary).length, focusTheme).toBeGreaterThan(3)
      expect(itemsOf(result.stretch).length, focusTheme).toBeGreaterThan(3)
      expect(result.primary?.estimatedMinutes ?? 0).toBeGreaterThanOrEqual(11)
    }
  })

  it('la contracción-relajación sale una vez y solo con nivel y sin precaución', () => {
    const notes = (over: Over) =>
      itemsOf(recommend({ focusTheme: 'hips', ...over }).primary).filter(
        (item) => item.note,
      )
    const level = (name: 'beginner' | 'intermediate') => ({
      sportProfiles: [sport('general', name)],
    })
    const [deep, ...others] = notes({ profile: level('intermediate') })
    expect(others).toEqual([])
    expect(deep?.prescription.value).toBeGreaterThanOrEqual(45)
    expect(notes({ profile: level('beginner') })).toEqual([])
    expect(notes({})).toEqual([])
    expect(
      notes({ profile: level('intermediate'), checkIn: { energy: 1 } }),
    ).toEqual([])
  })
})

describe('estiramientos de hoy', () => {
  it('dura lo que se pide, por todo el cuerpo y sin repetir la otra sesión', () => {
    for (const stretchMinutes of [5, 8, 12]) {
      const result = recommend({ stretchMinutes })
      const minutes = result.stretch?.estimatedMinutes ?? 0
      expect(Math.abs(minutes - stretchMinutes)).toBeLessThanOrEqual(1)
      const roles = new Set(rolesOf(result.stretch))
      expect([...roles].sort()).toEqual(['breathe', 'stretch'])
      expect(rolesOf(result.stretch).at(-1)).toBe('breathe')
      const areas = exercisesOf(result.stretch).flatMap(({ mobility }) =>
        mobility?.role === 'stretch' ? [mobility.targets[0]] : [],
      )
      expect(new Set(areas).size).toBeGreaterThanOrEqual(3)
      const used = new Set(itemsOf(result.primary).map((i) => i.exerciseId))
      for (const { exerciseId } of itemsOf(result.stretch)) {
        expect(used.has(exerciseId), exerciseId).toBe(false)
      }
    }
  })

  it('no hay ninguna sesión con una señal de alarma', () => {
    const result = recommend({ checkIn: { redFlags: ['acute-pain'] } })
    expect(result.primary).toBeUndefined()
    expect(result.stretch).toBeUndefined()
  })

  it('atiende antes lo que va corto esta semana', () => {
    const first = recommend()
    const done = [log('a', first.primary), log('b', first.stretch)]
    const target = (routine: GeneratedRoutine | undefined) =>
      new Set(
        exercisesOf(routine).flatMap(({ mobility }) =>
          mobility?.role === 'stretch' ? [mobility.targets[0]] : [],
        ),
      )
    const next = recommend({
      now: new Date(2026, 9, 10, 18),
      recentSessions: done,
    })
    const before = target(first.stretch)
    expect([...target(next.stretch)].some((item) => !before.has(item))).toBe(
      true,
    )
  })
})

describe('dosis semanal', () => {
  const HIPS: MobilityTarget[] = [...THEMES.hips.targets]
  const session = (
    change: Partial<SessionLog['completedItems'][number]>,
    startedAt = DAY,
  ): SessionLog => ({
    id: 's',
    startedAt: startedAt.toISOString(),
    plannedItems: [],
    completedItems: [
      {
        exerciseId: 'pigeon-stretch',
        prescription: byId.get('pigeon-stretch')!.defaultPrescription,
        completedSets: 2,
        skipped: false,
        ...change,
      },
    ],
  })
  const hips = (...sessions: SessionLog[]) =>
    doseOf(HIPS, stretchedSeconds(sessions, catalog.exercises, DAY, 0, 6))

  it('cuenta un solo lado y solo lo que se ha hecho', () => {
    expect(hips(session({}))).toBe(80)
    expect(hips(session({ completedSets: 1 }))).toBe(40)
    expect(hips(session({ skipped: true }))).toBe(0)
    expect(hips(session({ completedSets: 0 }))).toBe(0)
  })

  it('ignora lo dinámico, lo desconocido, lo de otra semana y lo futuro', () => {
    expect(hips(session({ exerciseId: 'hip-cars' }))).toBe(0)
    expect(hips(session({ exerciseId: 'ejercicio-borrado' }))).toBe(0)
    expect(hips(session({}, new Date(2026, 9, 2, 18)))).toBe(0)
    expect(hips(session({}, new Date(2026, 9, 10, 18)))).toBe(0)
  })

  it('enseña los minutos de la zona protagonista', () => {
    const result = recommend({
      focusTheme: 'hips',
      recentSessions: [session({}), session({})],
    })
    expect(result.dose).toEqual({ minutes: 2, goalMinutes: 10 })
  })

  it('distingue una sesión solo de estiramientos', () => {
    const result = recommend()
    const done = (routine: GeneratedRoutine | undefined) =>
      stretchedOn([log('x', routine)], catalog.exercises, DAY)
    expect(done(result.stretch)).toBe(true)
    expect(done(result.primary)).toBe(false)
  })
})
