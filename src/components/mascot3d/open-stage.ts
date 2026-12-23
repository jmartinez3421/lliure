import type { Stage } from './stage'

/**
 * Abre el escenario 3D. De momento solo existe en desarrollo: se activa en toda
 * la app de una vez, cuando estén revisados los 118 ejercicios (fase 6). La
 * condición va aquí, junto al `import()`, para que el build no incluya `three`.
 */
export const openStage: (() => Promise<Stage>) | undefined = import.meta.env.DEV
  ? () => import('./stage').then(({ loadStage }) => loadStage())
  : undefined
