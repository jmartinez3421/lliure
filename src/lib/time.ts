/** ISO-8601 del instante actual, aislado para no llamar a `Date` en render. */
export function nowIso(): string {
  return new Date().toISOString()
}

/** Instante actual en milisegundos (epoch). */
export function nowEpochMs(): number {
  return Date.now()
}
