import {
  APPLIED_MIGRATIONS_KEY,
  CONTENT_VERSION_KEY,
  LliureDatabase,
  MIGRATIONS,
  SCHEMA_VERSION,
  SCHEMA_VERSION_KEY,
} from './dexie/db'

/**
 * Abre la base de datos, registra el esquema y sella la versión de contenido.
 * Es idempotente: ejecutarla varias veces no duplica migraciones.
 */
export async function initializePersistence(
  db: LliureDatabase,
  contentVersion: string,
): Promise<void> {
  await db.open()

  const schemaEntry = await db.meta.get(SCHEMA_VERSION_KEY)
  if (!schemaEntry) {
    await db.meta.put({
      key: SCHEMA_VERSION_KEY,
      value: String(SCHEMA_VERSION),
    })
  }

  const migrationsEntry = await db.meta.get(APPLIED_MIGRATIONS_KEY)
  const applied: string[] = migrationsEntry
    ? (JSON.parse(migrationsEntry.value) as string[])
    : []
  for (const migration of MIGRATIONS) {
    if (!applied.includes(migration)) {
      applied.push(migration)
    }
  }
  await db.meta.put({
    key: APPLIED_MIGRATIONS_KEY,
    value: JSON.stringify(applied),
  })

  const contentEntry = await db.meta.get(CONTENT_VERSION_KEY)
  if (!contentEntry || contentEntry.value !== contentVersion) {
    await db.meta.put({ key: CONTENT_VERSION_KEY, value: contentVersion })
  }
}
