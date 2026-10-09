/** Id único, con `crypto.randomUUID` cuando está disponible. */
export function newId(): string {
  const cryptoRef = globalThis.crypto
  if (cryptoRef && typeof cryptoRef.randomUUID === 'function') {
    return cryptoRef.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
