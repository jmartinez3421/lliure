import { contentManifest } from '../src/content/content-manifest'
import { exerciseClips } from '../src/content/animations'
import { validateAnimations } from '../src/content/animations/validate'
import { wellnessProtocols } from '../src/content/wellness'
import { validateWellness } from '../src/content/wellness/validate'
import { validateContent } from '../src/content/validation'

const issues = [
  ...validateContent(contentManifest),
  ...validateAnimations(contentManifest.exercises, exerciseClips),
  ...validateWellness(wellnessProtocols),
]
const errors = issues.filter((issue) => issue.level === 'error')
const warnings = issues.filter((issue) => issue.level === 'warning')

for (const issue of issues) {
  const label = issue.level === 'error' ? 'ERROR' : 'WARN '
  const location = issue.ref ? ` (${issue.ref})` : ''
  console.log(`${label} [${issue.code}] ${issue.message}${location}`)
}

const summary = [
  `Contenido v${contentManifest.version}:`,
  `${contentManifest.exercises.length} ejercicios,`,
  `${contentManifest.routines.length} rutinas,`,
  `${contentManifest.assessments.length} evaluaciones,`,
  `${exerciseClips.length} animaciones,`,
  `${wellnessProtocols.length} prácticas de Calma.`,
].join(' ')

console.log(`\n${summary}`)
console.log(`${errors.length} errores, ${warnings.length} avisos.`)

if (errors.length > 0) {
  process.exit(1)
}
