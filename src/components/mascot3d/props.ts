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

/** Ancho de un apoyo: lo justo para las dos manos. */
const BOX_WIDTH = 76
const LINE = 1.5

/**
 * Objeto de un ejercicio, colocado donde lo pone el dibujo de perfil. Lo que aún
 * no se sabe dibujar en 3D devuelve `undefined`.
 */
export function createProp(prop: SceneProp): Object3D | undefined {
  if (prop.kind !== 'box') return undefined
  const group = new Group()
  const box = new Mesh(
    new BoxGeometry(BOX_WIDTH, prop.h, prop.w),
    new MeshToonMaterial({ color: '#c9a77c' }),
  )
  box.name = 'box'
  box.castShadow = true
  const outline = new Mesh(
    new BoxGeometry(BOX_WIDTH + LINE * 2, prop.h + LINE * 2, prop.w + LINE * 2),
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
