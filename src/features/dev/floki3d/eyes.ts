// PRUEBA DESECHABLE: ojos de anime dibujados a mano en un lienzo.
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { WolfExpression } from '@/domain/mascot/types'

/** Zona de la cara que ocupa cada ojo, en unidades de la cabeza. */
export const EYE = { x: 18.5, y: 44, w: 32, h: 40 } as const
const SCALE = 10
const INK = '#25282d'

const cache = new Map<string, CanvasTexture>()

export function eyeTexture(
  expression: WolfExpression,
  lid: 0 | 1 | 2,
  side: 1 | -1,
): CanvasTexture {
  const key = `${expression}/${lid}/${side}`
  const known = cache.get(key)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = EYE.w * SCALE
  canvas.height = EYE.h * SCALE
  const pen = canvas.getContext('2d')!
  // Origen en el centro del ojo; x crece hacia fuera de la cara.
  pen.scale(SCALE, SCALE)
  pen.translate(EYE.w / 2, EYE.h / 2)
  pen.scale(side, 1)
  pen.lineCap = pen.lineJoin = 'round'
  draw(pen, expression, lid, side)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  cache.set(key, texture)
  return texture
}

function draw(
  pen: CanvasRenderingContext2D,
  expression: WolfExpression,
  lid: 0 | 1 | 2,
  side: 1 | -1,
) {
  const stroke = (path: string, width: number) => {
    pen.strokeStyle = INK
    pen.lineWidth = width
    pen.stroke(new Path2D(path))
  }
  const wink = expression === 'wink' && side === -1
  // Una ceja siempre levantada: es su gesto.
  const raised = side === 1
  const brow = (drop = 0) =>
    stroke(
      raised
        ? `M-6.5 ${-11.5 + drop}Q1 ${-17 + drop} 9 ${-12.5 + drop}`
        : `M-8 ${-8.6 + drop}Q0 ${-10.6 + drop} 9 ${-10.4 + drop}`,
      3,
    )
  if (expression === 'effort') {
    stroke('M7 -5L-5 0.5L7 5.5', 3)
    stroke('M-8 -9L8 -11.5', 3.2)
    return
  }
  if (expression === 'howl-happy' || wink) {
    stroke('M-8 3Q0 -7 8 2', 3)
    brow(-1)
    return
  }
  if (expression === 'zen-closed' || lid === 2) {
    stroke('M-8.5 1.5Q0 5.5 8.5 0', 3)
    brow(1)
    return
  }

  // Ojo rasgado: párpado casi recto que corta el iris y base redondeada.
  const heavy = expression === 'sleepy' ? 3 : raised ? 0 : 0.9
  const top = (lid === 1 ? 3.6 : 0) + heavy
  const upper = `M-8.8 ${-2.6 + top}Q-1 ${-5.4 + top} 9.2 ${-4.6 + top}`
  const eye = new Path2D(
    `${upper}Q9.4 3.4 3.4 6.4Q-5.6 8.4 -8.8 ${-2.6 + top}Z`,
  )
  pen.save()
  pen.clip(eye)
  pen.fillStyle = '#ffffff'
  pen.fillRect(-16, -16, 32, 32)
  const glow = pen.createLinearGradient(0, -5, 0, 7)
  glow.addColorStop(0, '#2e1a10')
  glow.addColorStop(0.5, '#6b3e1f')
  glow.addColorStop(1, '#a9683a')
  pen.fillStyle = glow
  pen.beginPath()
  pen.ellipse(0.2, 0.4, 5.7, 6.4, 0, 0, Math.PI * 2)
  pen.fill()
  pen.fillStyle = '#1d1512'
  pen.beginPath()
  pen.ellipse(0.2, 0.2, 2.6, 3.4, 0, 0, Math.PI * 2)
  pen.fill()
  // Un solo brillo, pequeño y del lado de la luz.
  pen.fillStyle = '#ffffff'
  pen.beginPath()
  pen.ellipse(0.2 + side * 2.3, -1.2 + top * 0.6, 1.5, 1.7, 0, 0, Math.PI * 2)
  pen.fill()
  pen.fillStyle = 'rgba(37, 40, 61, 0.28)'
  pen.fillRect(-12, -6 + top, 24, 3)
  pen.restore()
  pen.strokeStyle = INK
  pen.lineWidth = 1.1
  pen.stroke(eye)
  stroke(upper, 2.9)
  brow(expression === 'sleepy' ? 1.5 : 0)
}
