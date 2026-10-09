import { writeFileSync } from 'node:fs'
import { es } from '../src/app/i18n/locales/es'
import { contentManifest } from '../src/content/content-manifest'
import type { Exercise } from '../src/domain/exercise/types'

/**
 * Genera `docs/EXERCISES.md` a partir del contenido. Uso:
 * `tsx scripts/generate-exercises-doc.ts`
 */
function dose(exercise: Exercise): string {
  const p = exercise.defaultPrescription
  const unit = es.units[p.unit]
  const perSide = p.perSide ? ' por lado' : ''
  const rest = p.restSeconds ? `, descanso ${p.restSeconds}s` : ''
  const tempo = p.tempo ? `, tempo ${p.tempo}` : ''
  return `${p.sets} × ${p.value} ${unit}${perSide}${rest}${tempo}`
}

const regionLabels = (ex: Exercise) =>
  ex.regions.map((region) => es.enums.regions[region]).join(', ')

const rows = contentManifest.exercises
  .map((ex, index) => {
    const regions = regionLabels(ex)
    const methods = ex.methods.map((m) => es.enums.methods[m]).join(', ')
    return `| ${index + 1} | **${ex.name.es}** | \`${ex.slug}\` | ${regions} | ${methods} | ${dose(ex)} |`
  })
  .join('\n')

const details = contentManifest.exercises
  .map((ex, index) => {
    const goals = ex.goals.map((g) => es.enums.goals[g]).join(', ')
    const equipment = ex.equipment
      .map((item) => es.enums.equipment[item])
      .join(', ')
    const sports = ex.sports.map((s) => es.sports.names[s]).join(', ')
    const lines = [
      `### ${index + 1}. ${ex.name.es}  \`${ex.slug}\``,
      '',
      `- **Regiones:** ${regionLabels(ex)}`,
      `- **Métodos:** ${ex.methods.map((m) => es.enums.methods[m]).join(', ')}`,
      `- **Objetivos:** ${goals}`,
      `- **Deportes:** ${sports}`,
      `- **Momento:** ${ex.timing.join(', ')}`,
      `- **Equipo:** ${equipment}`,
      `- **Dosis por defecto:** ${dose(ex)}`,
      `- **Resumen:** ${ex.summary.es}`,
    ]
    if (ex.regressions.length > 0 || ex.progressions.length > 0) {
      lines.push(
        `- **Regresión / progresión:** ${ex.regressions.join(', ') || '—'} / ${ex.progressions.join(', ') || '—'}`,
      )
    }
    lines.push(`- **Evidencia:** ${ex.evidence.map((e) => e.level).join(', ')}`)
    if (ex.externalResources && ex.externalResources.length > 0) {
      const resources = ex.externalResources
        .map((r) => `[${r.source}](${r.url}) (${r.type}, ${r.status})`)
        .join(' · ')
      lines.push(`- **Recursos externos:** ${resources}`)
    }
    return lines.join('\n')
  })
  .join('\n\n')

const doc = `# Ejercicios

Catálogo de Lliure (${contentManifest.exercises.length} ejercicios), en español/catalán/inglés.
Generado desde \`src/content/exercises\` con \`bunx tsx scripts/generate-exercises-doc.ts\`.

## Índice

| # | Ejercicio | Slug | Regiones | Métodos | Dosis por defecto |
| --- | --- | --- | --- | --- | --- |
${rows}

## Detalle

${details}
`

writeFileSync('docs/EXERCISES.md', doc)
console.log(
  `Wrote docs/EXERCISES.md (${contentManifest.exercises.length} exercises)`,
)
