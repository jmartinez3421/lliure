const SECONDS = 3
/** Un paso más corto sería casi todo cuenta atrás. */
const MIN_STEP_MS = 5_000

/** Segundo de la cuenta atrás (3, 2, 1) o `undefined` si no toca. */
export function countdownSecond(
  remainingMs: number,
  durationMs: number,
): number | undefined {
  if (durationMs < MIN_STEP_MS || remainingMs <= 0) return undefined
  const second = Math.ceil(remainingMs / 1000)
  return second <= SECONDS ? second : undefined
}
