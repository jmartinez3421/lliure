import {
  EXPORT_SCHEMA_VERSION,
  type ExportBundle,
  type ExportData,
} from '@/application/ports/export-import'

const EMPTY_DATA: ExportData = {
  sessions: [],
  checkIns: [],
  assessments: [],
  profiles: [],
  weeklyPlans: [],
  customRoutines: [],
  favorites: [],
  restrictions: [],
  settings: [],
  breathingPresets: [],
  breathingSessions: [],
  programEnrollments: [],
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
      favorites: data.favorites ?? [],
      restrictions: data.restrictions ?? [],
      settings: data.settings ?? [],
      breathingPresets: data.breathingPresets ?? [],
      breathingSessions: data.breathingSessions ?? [],
      programEnrollments: data.programEnrollments ?? [],
    },
  }
}
