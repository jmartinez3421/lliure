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
const STAGE = /^stage-/
/** Direcciones de fuera; la de w3.org es un nombre, no se pide. */
const REMOTE = /https?:\/\/(?!www\.w3\.org)[\w.-]+/g

/** Lo que el build no cumple: el 3D, fuera del arranque y dentro de su peso. */
export function buildIssues({
  html,
  files,
  photos: wanted,
}: {
  /** `index.html`: lo que nombra se carga al arrancar. */
  readonly html: string
  readonly files: readonly BuiltFile[]
  /** Nombres de las fotos que tienen que estar. */
  readonly photos: readonly string[]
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
  // Las pantallas se cargan aparte y no salen en `index.html`: el 3D solo puede
  // ir en su propio trozo, que nadie pide hasta que hace falta.
  const [stages, others] = [true, false].map((own) =>
    scripts.filter((script) => STAGE.test(script.name) === own),
  ) as [BuiltFile[], BuiltFile[]]
  for (const script of others) {
    if (has3d(script) && !html.includes(script.name)) {
      issues.push(`${script.name}: lleva el 3D; solo puede ir en stage`)
    }
  }
  if (!stages.some(has3d)) issues.push('falta el 3D')
  for (const { name, bytes } of stages) {
    const outside = new TextDecoder().decode(bytes).matchAll(REMOTE)
    for (const [url] of outside) issues.push(`${name}: pide ${url}`)
  }

  const mesh = files.find(({ name }) => name.endsWith('.mesh'))
  if (!mesh) issues.push('falta la malla')
  else if ((mesh.gzip ?? mesh.bytes.length) > MESH) {
    issues.push(`${mesh.name}: pasa de ${kb(MESH)} comprimida`)
  }

  const photos = files.filter(({ name }) => name.endsWith('.webp'))
  for (const photo of wanted) {
    if (!photos.some(({ name }) => name.startsWith(photo))) {
      issues.push(`falta la foto ${photo}`)
    }
  }
  for (const { name, bytes } of photos) {
    if (bytes.length > PHOTO) issues.push(`${name}: ${kb(bytes.length)}`)
  }
  return issues
}
