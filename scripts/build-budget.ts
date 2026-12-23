export type BuiltFile = {
  readonly name: string
  readonly bytes: Uint8Array
  /** Lo que pesa comprimido, si se ha medido. */
  readonly gzip?: number
}

const KB = 1000
const STARTUP = 500 * KB
const MESH = 600 * KB
const PHOTO = 30 * KB
/** Solo está en el código de `three`. */
const THREE = 'WebGLRenderer'

/** Lo que el build no cumple: el 3D, fuera del arranque y dentro de su peso. */
export function buildIssues({
  html,
  files,
}: {
  /** `index.html`: lo que nombra se carga al arrancar. */
  readonly html: string
  readonly files: readonly BuiltFile[]
}): string[] {
  const issues: string[] = []
  const kb = (bytes: number) => `${Math.round(bytes / KB)} kB`
  const scripts = files.filter(({ name }) => name.endsWith('.js'))
  const has3d = ({ bytes }: BuiltFile) =>
    new TextDecoder().decode(bytes).includes(THREE)

  for (const script of scripts.filter(({ name }) => html.includes(name))) {
    if (has3d(script)) issues.push(`${script.name}: el 3D está en el arranque`)
    if (script.bytes.length > STARTUP) {
      issues.push(`${script.name}: ${kb(script.bytes.length)} en el arranque`)
    }
  }
  if (!scripts.some(has3d)) issues.push('falta el 3D')

  const mesh = files.find(({ name }) => name.endsWith('.mesh'))
  if (!mesh) issues.push('falta la malla')
  else if ((mesh.gzip ?? mesh.bytes.length) > MESH) {
    issues.push(`${mesh.name}: pasa de ${kb(MESH)} comprimida`)
  }

  const photos = files.filter(({ name }) => name.endsWith('.webp'))
  if (!photos.some(({ name }) => name.startsWith('floki-idle-rebel'))) {
    issues.push('falta la foto de Senda')
  }
  for (const { name, bytes } of photos) {
    if (bytes.length > PHOTO) issues.push(`${name}: ${kb(bytes.length)}`)
  }
  return issues
}
