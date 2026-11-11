import { describe, expect, it } from 'vitest'
import { customRoutineFromTemplate } from '@/features/routines/adaptTemplate'
import { routines } from '@/content'

describe('adapt routine template', () => {
  it('copies a template into a custom routine without mutating it', () => {
    const template = routines[0]
    if (!template) throw new Error('Expected a template')
    const custom = customRoutineFromTemplate(template, {
      id: 'custom-1',
      now: '2026-11-11T00:00:00.000Z',
    })
    expect(custom.id).toBe('custom-1')
    expect(custom.name).toEqual(template.name)
    expect(custom.items).toEqual(template.items)
    expect(custom.createdAt).toBe('2026-11-11T00:00:00.000Z')
    expect(custom.updatedAt).toBe('2026-11-11T00:00:00.000Z')
    expect(custom.kind).toBe(template.kind)
    expect(custom.items).not.toBe(template.items)
  })
})
