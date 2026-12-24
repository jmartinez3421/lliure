import type { Stage } from './stage'

/**
 * Abre el escenario 3D. `three` y la malla pesan: se piden aquí, después de
 * pintar la pantalla, y nunca desde un módulo del arranque.
 */
export const openStage = (): Promise<Stage> =>
  import('./stage').then(({ loadStage }) => loadStage())
