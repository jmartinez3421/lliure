import type { Exercise } from '../domain/exercise/types'
import type { ContentManifest } from './content-manifest'

/**
 * Genera la documentación del catálogo a partir de los datos. Es una función
 * pura: la usa el script `content:docs` y un test que falla si el fichero
 * `docs/CATALOG.md` deja de estar sincronizado con el contenido.
 */
function dose(exercise: Exercise): string {
  const prescription = exercise.defaultPrescription
  const perSide = prescription.perSide ? ' por lado' : ''
  const rest = prescription.restSeconds
    ? `, descanso ${prescription.restSeconds}s`
    : ''
  return `${prescription.sets} × ${prescription.value} ${prescription.unit}${perSide}${rest}`
}

function coverage(manifest: ContentManifest): string {
  const total = manifest.exercises.length
  const count = (predicate: (exercise: Exercise) => boolean): number =>
    manifest.exercises.filter(predicate).length
  const rows: [string, number][] = [
    ['regiones', count((exercise) => exercise.regions.length > 0)],
    ['métodos', count((exercise) => exercise.methods.length > 0)],
    ['objetivos', count((exercise) => exercise.goals.length > 0)],
    [
      'capacidades',
      count((exercise) => (exercise.capacities?.length ?? 0) > 0),
    ],
    ['acciones', count((exercise) => (exercise.actions?.length ?? 0) > 0)],
    ['fases', count((exercise) => (exercise.phases?.length ?? 0) > 0)],
    ['complejidad', count((exercise) => exercise.complexity !== undefined)],
    ['impacto', count((exercise) => exercise.impact !== undefined)],
    [
      'alternativas',
      count((exercise) => (exercise.alternatives?.length ?? 0) > 0),
    ],
    ['media', count((exercise) => exercise.media.length > 0)],
    ['evidencia', count((exercise) => exercise.evidence.length > 0)],
    [
      'duplicados documentados',
      count((exercise) => Boolean(exercise.duplicateOf)),
    ],
  ]
  return rows
    .map(([label, value]) => `- ${label}: ${value}/${total}`)
    .join('\n')
}

export function buildCatalogMarkdown(manifest: ContentManifest): string {
  const lines: string[] = []
  lines.push('# Catálogo')
  lines.push('')
  lines.push(
    '> Generado automáticamente desde `src/content` con `bun run content:docs`. No editar a mano.',
  )
  lines.push('')
  lines.push(`Contenido v${manifest.version} (${manifest.updatedAt}).`)
  lines.push('')

  lines.push(`## Ejercicios (${manifest.exercises.length})`)
  lines.push('')
  lines.push('| id | nombre (es) | regiones | métodos | dosis | duplicado de |')
  lines.push('| --- | --- | --- | --- | --- | --- |')
  for (const exercise of manifest.exercises) {
    lines.push(
      `| \`${exercise.id}\` | ${exercise.name.es} | ${exercise.regions.join(', ')} | ${exercise.methods.join(', ')} | ${dose(exercise)} | ${exercise.duplicateOf ?? ''} |`,
    )
  }
  lines.push('')

  lines.push(`## Rutinas (${manifest.routines.length})`)
  lines.push('')
  lines.push('| id | nombre (es) | tipo | min | items |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const routine of manifest.routines) {
    lines.push(
      `| \`${routine.id}\` | ${routine.name.es} | ${routine.kind} | ${routine.estimatedMinutes} | ${routine.items.length} |`,
    )
  }
  lines.push('')

  lines.push(`## Evaluaciones (${manifest.assessments.length})`)
  lines.push('')
  lines.push('| id | nombre (es) | unidad | lados |')
  lines.push('| --- | --- | --- | --- |')
  for (const assessment of manifest.assessments) {
    lines.push(
      `| \`${assessment.id}\` | ${assessment.name.es} | ${assessment.unit} | ${assessment.sides} |`,
    )
  }
  lines.push('')

  lines.push(`## Programas (${manifest.programs.length})`)
  lines.push('')
  lines.push('| id | nombre (es) | semanas | sesiones/semana | bloques |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const program of manifest.programs) {
    lines.push(
      `| \`${program.id}\` | ${program.title.es} | ${program.durationWeeks} | ${program.sessionsPerWeek} | ${program.blocks.length} |`,
    )
  }
  lines.push('')

  lines.push('## Cobertura de metadatos (ejercicios)')
  lines.push('')
  lines.push(coverage(manifest))
  lines.push('')

  return lines.join('\n')
}
