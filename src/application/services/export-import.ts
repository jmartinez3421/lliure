import {
  EXPORT_SCHEMA_VERSION,
  type ExportBundle,
  type ExportData,
} from '@/application/ports/export-import'

/** Máximo de filas totales que se aceptan en un import (defensa anti-abuso). */
export const MAX_IMPORT_ROWS = 200_000

const EMPTY_DATA: ExportData = {
  sessions: [],
  checkIns: [],
  assessments: [],
  profiles: [],
  weeklyPlans: [],
  customRoutines: [],
  customExercises: [],
  favorites: [],
  restrictions: [],
  settings: [],
  breathingPresets: [],
  breathingSessions: [],
  programEnrollments: [],
  reminders: [],
  gamification: [],
  wellnessLogs: [],
}

/**
 * Valida un posible bundle **sin lanzar**. Devuelve claves i18n de error (vacío
 * = válido). La UI la usa para previsualizar antes de importar.
 */
export function validateImportBundle(bundle: unknown): string[] {
  const errors: string[] = []
  if (!bundle || typeof bundle !== 'object') {
    return ['import.error.notObject']
  }
  const candidate = bundle as Partial<ExportBundle>
  if (candidate.app !== 'lliure') errors.push('import.error.notLliure')
  if (
    typeof candidate.schemaVersion !== 'number' ||
    !Number.isFinite(candidate.schemaVersion) ||
    candidate.schemaVersion > EXPORT_SCHEMA_VERSION
  ) {
    errors.push('import.error.version')
  }
  if (candidate.data && typeof candidate.data === 'object') {
    let total = 0
    for (const value of Object.values(candidate.data)) {
      if (!Array.isArray(value)) {
        errors.push('import.error.field')
        break
      }
      total += value.length
    }
    if (total > MAX_IMPORT_ROWS) errors.push('import.error.size')
  }
  return errors
}

/**
 * Normaliza un export para importarlo: valida app/versión y rellena arrays que
 * falten (migración de exports antiguos). Lanza si el archivo no es de Lliure o
 * si es de una versión futura.
 */
export function normalizeImportBundle(bundle: ExportBundle): ExportBundle {
  if (bundle.app !== 'lliure') {
    throw new Error('El archivo no es un export de Lliure')
  }
  if (bundle.schemaVersion > EXPORT_SCHEMA_VERSION) {
    throw new Error(
      `schemaVersion ${bundle.schemaVersion} no soportado (máximo ${EXPORT_SCHEMA_VERSION})`,
    )
  }
  const data = bundle.data ?? EMPTY_DATA
  return {
    ...bundle,
    schemaVersion: bundle.schemaVersion ?? EXPORT_SCHEMA_VERSION,
    data: {
      sessions: data.sessions ?? [],
      checkIns: data.checkIns ?? [],
      assessments: data.assessments ?? [],
      profiles: data.profiles ?? [],
      weeklyPlans: data.weeklyPlans ?? [],
      customRoutines: data.customRoutines ?? [],
      customExercises: data.customExercises ?? [],
      favorites: data.favorites ?? [],
      restrictions: data.restrictions ?? [],
      settings: data.settings ?? [],
      breathingPresets: data.breathingPresets ?? [],
      breathingSessions: data.breathingSessions ?? [],
      programEnrollments: data.programEnrollments ?? [],
      reminders: data.reminders ?? [],
      gamification: data.gamification ?? [],
      wellnessLogs: data.wellnessLogs ?? [],
    },
  }
}

/** Resumen del contenido de un bundle (para previsualización). */
export function summarizeBundle(bundle: ExportBundle): {
  total: number
  counts: Partial<Record<keyof ExportData, number>>
} {
  const data = normalizeImportBundle(bundle).data
  const counts: Partial<Record<keyof ExportData, number>> = {}
  let total = 0
  for (const [key, value] of Object.entries(data)) {
    counts[key as keyof ExportData] = value.length
    total += value.length
  }
  return { total, counts }
}
