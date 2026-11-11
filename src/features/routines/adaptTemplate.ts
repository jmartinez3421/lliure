import type { CustomRoutine } from '@/domain/profile/types'
import type { RoutineTemplate } from '@/domain/routine/types'

/** Copia una plantilla de contenido a una rutina propia editable. */
export function customRoutineFromTemplate(
  template: RoutineTemplate,
  options: { id: string; now: string },
): CustomRoutine {
  return {
    id: options.id,
    name: { ...template.name },
    items: structuredClone(template.items),
    createdAt: options.now,
    updatedAt: options.now,
    kind: template.kind,
  }
}
