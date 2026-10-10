import { describe, expect, it } from 'vitest'
import {
  completedSession,
  doubleDayProfile,
  fixtureCatalog,
  highFatigueCheckIn,
  imminentActivityCheckIn,
  longHistory,
  lowTimeProfile,
  multiSportProfile,
  neutralCheckIn,
  newUserProfile,
  partialSession,
  redFlagCheckIn,
  regionalReadinessCheckIn,
  restrictionFor,
} from './fixtures'

describe('fixtures', () => {
  it('cubre los escenarios del roadmap con datos deterministas', () => {
    expect(newUserProfile().sports.length).toBeGreaterThan(0)
    expect(multiSportProfile().sportProfiles?.length).toBe(2)
    expect(lowTimeProfile().preferredSessionMinutes).toBeLessThanOrEqual(8)
    expect(doubleDayProfile().doubleDays).toContain('wed')
    expect(highFatigueCheckIn().fatigue).toBeGreaterThanOrEqual(9)
    expect(redFlagCheckIn().redFlags).toContain('acute-pain')
    expect(
      imminentActivityCheckIn('running').nextActivity?.startsInMinutes,
    ).toBe(45)
    expect(restrictionFor('shoulder-scapula').region).toBe('shoulder-scapula')
  })

  it('expone granularidad regional opcional en el check-in', () => {
    const checkIn = regionalReadinessCheckIn()
    expect(checkIn.stiffnessByRegion?.['thoracic-spine']).toBeGreaterThan(0)
    expect(checkIn.sorenessByRegion?.['shoulder-scapula']).toBeGreaterThan(0)
  })

  it('produce un catálogo de prueba con candidatos por región', () => {
    expect(fixtureCatalog.exercises.length).toBeGreaterThanOrEqual(8)
    expect(fixtureCatalog.routines.length).toBeGreaterThan(0)
  })

  it('genera un histórico largo y reproducible', () => {
    const first = longHistory(10)
    const second = longHistory(10)
    expect(first).toHaveLength(10)
    expect(first.map((session) => session.id)).toEqual(
      second.map((session) => session.id),
    )
    expect(first[0]?.startedAt).toBe('2026-01-01T08:00:00.000Z')
  })

  it('distingue sesión completa de parcial', () => {
    expect(
      completedSession().completedItems.every((item) => !item.skipped),
    ).toBe(true)
    expect(partialSession().completedItems.some((item) => item.skipped)).toBe(
      true,
    )
  })

  it('el check-in neutro no tiene señales de riesgo', () => {
    const checkIn = neutralCheckIn()
    expect(checkIn.pain).toBe(0)
    expect(checkIn.redFlags).toHaveLength(0)
  })
})
