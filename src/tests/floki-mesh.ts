import inline from '@/components/mascot3d/floki.mesh?inline'
import { decodeMesh } from '@/components/mascot3d/mesh-format'

/** La malla real, sin red. */
export const flokiMesh = decodeMesh(
  Uint8Array.from(atob(inline.split(',')[1]!), (char) => char.charCodeAt(0)),
)

/** happy-dom no dibuja: un lienzo 2D que acepta cualquier orden. */
export function fakeCanvas2d(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => undefined }
  return new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) =>
      target[key] ??
      (key === 'createLinearGradient' ? () => gradient : () => undefined),
  }) as unknown as CanvasRenderingContext2D
}
