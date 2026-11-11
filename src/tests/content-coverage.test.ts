import { describe, expect, it } from 'vitest'
import { contentManifest } from '@/content/content-manifest'
import { buildContentCoverage } from '@/content/coverage'

describe('content coverage', () => {
  it('summarises the catalogue without inventing counts', () => {
    const report = buildContentCoverage(contentManifest)
    expect(report.exercises.total).toBe(94)
    expect(report.exercises.visible).toBe(88)
    expect(report.exercises.duplicates).toBe(6)
    expect(report.routines.total).toBe(40)
    expect(report.sports).toHaveLength(36)
    expect(report.methods.map((method) => method.id)).toContain('pnf')
  })

  it('reports missing metadata and empty sports', () => {
    const report = buildContentCoverage(contentManifest)
    expect(report.exercises.missingPhases).toBeInstanceOf(Array)
    expect(report.exercises.missingAlternatives).toHaveLength(94)
    expect(
      report.sports.filter((sport) => sport.exerciseCount === 0),
    ).toHaveLength(10)
  })

  it('covers ankle and knee metadata', () => {
    const report = buildContentCoverage(contentManifest)
    const ids = [
      'knee-to-wall',
      'soleus-stretch',
      'gastrocnemius-stretch',
      'reverse-nordic',
      'terminal-knee-extension',
      'step-down-slow',
    ]
    for (const id of ids) {
      expect(report.exercises.missingCapacities).not.toContain(id)
      expect(report.exercises.missingPhases).not.toContain(id)
      expect(report.exercises.missingComplexity).not.toContain(id)
      expect(report.exercises.missingImpact).not.toContain(id)
    }
  })

  it('covers hip metadata', () => {
    const report = buildContentCoverage(contentManifest)
    const ids = [
      'hip-90-90-switch',
      'hip-90-90-lift-off',
      'adductor-rock-back',
      'cossack-squat',
      'couch-stretch',
      'hip-airplane',
      'piriformis-stretch',
      'hamstring-hinge-stretch',
      'adductor-sumo-stretch',
    ]
    for (const id of ids) {
      expect(report.exercises.missingCapacities).not.toContain(id)
      expect(report.exercises.missingPhases).not.toContain(id)
      expect(report.exercises.missingComplexity).not.toContain(id)
      expect(report.exercises.missingImpact).not.toContain(id)
    }
  })

  it('covers thoracic and breathing metadata', () => {
    const report = buildContentCoverage(contentManifest)
    const ids = [
      'open-book',
      'thoracic-rotation-quadruped',
      'bench-thoracic-extension',
      'cat-camel',
      'thoracic-windmill',
      'foam-roller-thoracic',
      'breathing-360',
      'box-breathing',
      'crocodile-breathing',
    ]
    for (const id of ids) {
      expect(report.exercises.missingCapacities).not.toContain(id)
      expect(report.exercises.missingPhases).not.toContain(id)
      expect(report.exercises.missingComplexity).not.toContain(id)
      expect(report.exercises.missingImpact).not.toContain(id)
    }
  })

  it('covers shoulder, wrist and neck metadata', () => {
    const report = buildContentCoverage(contentManifest)
    const ids = [
      'shoulder-car',
      'wall-slide-liftoff',
      'band-external-rotation',
      'scapular-pull-up',
      'prone-y-raise',
      'sleeper-stretch',
      'wrist-car',
      'wrist-flexor-stretch',
      'wrist-extensor-stretch',
      'forearm-pronation-supination',
      'chin-tuck',
      'cervical-rotation',
      'upper-trap-stretch',
    ]
    for (const id of ids) {
      expect(report.exercises.missingCapacities).not.toContain(id)
      expect(report.exercises.missingPhases).not.toContain(id)
      expect(report.exercises.missingComplexity).not.toContain(id)
      expect(report.exercises.missingImpact).not.toContain(id)
    }
  })

  it('covers the remaining multisport metadata', () => {
    const report = buildContentCoverage(contentManifest)
    expect(report.exercises.missingComplexity).toEqual([])
    expect(report.exercises.missingImpact).toEqual([])
  })

  it('keeps the P0 metadata complete', () => {
    const report = buildContentCoverage(contentManifest)
    expect(report.exercises.missingCapacities).toEqual([])
    expect(report.exercises.missingPhases).toEqual([])
    expect(report.exercises.missingComplexity).toEqual([])
    expect(report.exercises.missingImpact).toEqual([])
  })
})
