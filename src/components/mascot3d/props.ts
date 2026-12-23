import {
  BackSide,
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  type Object3D,
} from 'three'
import { GROUND_Y, STAGE } from '@/domain/mascot/skeleton'
import type { SceneProp } from '@/domain/mascot/types'
import { INK } from './face'

/** Un banco es ancho; un poste, lo justo para agarrarlo sin tapar a Floki. */
const widthOf = ({ w, h }: { w: number; h: number }) => (h > w * 3 ? 36 : 76)
const LINE = 1.5

/**
 * Objeto de un ejercicio, colocado donde lo pone el dibujo de perfil. Lo que aún
 * no se sabe dibujar en 3D devuelve `undefined`.
 */
export function createProp(prop: SceneProp): Object3D | undefined {
  if (prop.kind !== 'box') return undefined
  const width = widthOf(prop)
  const group = new Group()
  const box = new Mesh(
    new BoxGeometry(width, prop.h, prop.w),
    new MeshToonMaterial({ color: '#c9a77c' }),
  )
  box.name = 'box'
  box.castShadow = true
  const outline = new Mesh(
    new BoxGeometry(width + LINE * 2, prop.h + LINE * 2, prop.w + LINE * 2),
    new MeshBasicMaterial({ color: INK, side: BackSide }),
  )
  group.add(box, outline)
  group.position.set(
    0,
    GROUND_Y - prop.y - prop.h / 2,
    prop.x + prop.w / 2 - STAGE / 2,
  )
  return group
}

/** Libera lo que creó `createProp`. */
export function disposeProp(prop: Object3D): void {
  prop.traverse((item) => {
    if (!(item instanceof Mesh)) return
    item.geometry.dispose()
    item.material.dispose()
  })
}
