import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
} from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Runner de Gradle para Android. Resuelve un JDK 21 (lo exige Capacitor 8),
 * lanza la tarea indicada en `android/` y publica los artefactos generados
 * (APK/AAB) en `builds/Lliure_<version>.<formato>`.
 * Uso: `tsx scripts/android.ts <task>`.
 */
const task = process.argv[2] ?? 'assembleDebug'

const repoRoot = fileURLToPath(new URL('..', import.meta.url))

/** Versión de la app: única fuente de verdad en package.json. */
function packageVersion(): string {
  const pkg = JSON.parse(
    readFileSync(join(repoRoot, 'package.json'), 'utf8'),
  ) as { version?: string }
  return pkg.version ?? '0.0.0'
}

/**
 * Localiza los artefactos que Gradle deja para una tarea `assemble*`/`bundle*`.
 * `assembleDebug` → `outputs/apk/debug/*.apk`; `bundleRelease` →
 * `outputs/bundle/release/*.aab`.
 */
function collectArtifacts(buildTask: string): string[] {
  const match = /^(assemble|bundle)([A-Za-z0-9]+)$/.exec(buildTask)
  if (!match) return []

  const kind = match[1] === 'assemble' ? 'apk' : 'bundle'
  const extension = kind === 'apk' ? '.apk' : '.aab'
  const dir = join(
    repoRoot,
    'android',
    'app',
    'build',
    'outputs',
    kind,
    match[2].toLowerCase(),
  )
  if (!existsSync(dir)) return []

  return (
    readdirSync(dir)
      .filter((file) => file.endsWith(extension))
      // Si conviven firmado y `-unsigned`, el firmado se copia después y gana.
      .sort(
        (a, b) =>
          Number(a.includes('unsigned')) - Number(b.includes('unsigned')),
      )
      .map((file) => join(dir, file))
  )
}

/** Copia los artefactos generados a `builds/` con nombre `Lliure_<version>.<formato>`. */
function publishArtifacts(buildTask: string): void {
  const artifacts = collectArtifacts(buildTask)
  if (artifacts.length === 0) return

  const version = packageVersion()
  const buildsDir = join(repoRoot, 'builds')
  mkdirSync(buildsDir, { recursive: true })

  for (const artifact of artifacts) {
    const format = extname(artifact).slice(1)
    const destination = join(buildsDir, `Lliure_${version}.${format}`)
    copyFileSync(artifact, destination)
    console.log(`Artefacto publicado: ${destination}`)
  }
}

function javaMajor(home: string): number | undefined {
  const javaBin = join(
    home,
    'bin',
    process.platform === 'win32' ? 'java.exe' : 'java',
  )
  if (!existsSync(javaBin)) return undefined
  const result = spawnSync(javaBin, ['-version'], { encoding: 'utf8' })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  const match = output.match(/version "(\d+)/)
  return match ? Number(match[1]) : undefined
}

function brewPrefix(pkg: string): string | undefined {
  try {
    return execFileSync('brew', ['--prefix', pkg], { encoding: 'utf8' }).trim()
  } catch {
    return undefined
  }
}

function resolveJdk21(): string | undefined {
  const candidates: Array<string | undefined> = [process.env.JAVA_HOME]

  if (process.platform === 'darwin') {
    try {
      candidates.push(
        execFileSync('/usr/libexec/java_home', ['-v', '21'], {
          encoding: 'utf8',
        }).trim(),
      )
    } catch {
      // No hay JDK 21 registrado en /Library/Java.
    }
    candidates.push(
      '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    )
    for (const pkg of ['openjdk@21', 'openjdk']) {
      const prefix = brewPrefix(pkg)
      if (prefix) {
        candidates.push(
          prefix,
          join(prefix, 'libexec', 'openjdk.jdk', 'Contents', 'Home'),
        )
      }
    }
  }

  if (process.platform === 'linux') {
    candidates.push(
      '/usr/lib/jvm/java-21-openjdk-amd64',
      '/usr/lib/jvm/openjdk-21',
    )
  }

  for (const candidate of candidates) {
    if (candidate && javaMajor(candidate) === 21) return candidate
  }
  return undefined
}

const jdk = resolveJdk21()
if (!jdk) {
  console.error(
    [
      'No se encontró un JDK 21 (Capacitor 8 lo exige para Gradle).',
      'Android Studio incluye un JBR 21, o define JAVA_HOME apuntando a un JDK 21.',
      'Ver docs/RELEASE_ANDROID.md.',
    ].join('\n'),
  )
  process.exit(1)
}

const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew'
console.log(`android: usando JAVA_HOME=${jdk}`)
const result = spawnSync(gradlew, [task, '--no-daemon', '--console=plain'], {
  cwd: 'android',
  stdio: 'inherit',
  env: { ...process.env, JAVA_HOME: jdk },
  shell: process.platform === 'win32',
})

if (result.status === 0) {
  publishArtifacts(task)
}

process.exit(result.status ?? 1)
