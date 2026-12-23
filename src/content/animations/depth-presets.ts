import type { Camera3d, Depth, Extra } from '../../domain/mascot/depth'
import type { Vec3 } from '../../domain/mascot/pose3d'

type Profile = Extract<Depth, { kind: 'profile' }>
type Front = Extract<Depth, { kind: 'front' }>
type Overrides = Partial<Omit<Profile, 'kind' | 'camera' | 'width'>> & {
  camera?: Partial<Camera3d>
  width?: Partial<Profile['width']>
}

/** Un punto de partida por postura; cada ejercicio cambia solo lo suyo. */
const preset =
  (base: Omit<Profile, 'kind'>) =>
  ({ camera, width, ...rest }: Overrides = {}): Depth => ({
    ...base,
    ...rest,
    kind: 'profile',
    camera: { ...base.camera, ...camera },
    width: { ...base.width, ...width },
  })

/** De pie, de rodillas o en zancada. */
export const standing = preset({
  camera: { azimuth: -52, polar: 78, focus: 163, size: 385 },
  toeOut: 8,
  width: { knee: 16, ankle: 16, elbow: 38, wrist: 34 },
})
/** Sentado en el suelo o en una silla. */
export const seated = preset({
  camera: { azimuth: -50, polar: 74, focus: 95, size: 330 },
  toeOut: 8,
  width: { knee: 17, ankle: 16, elbow: 40, wrist: 34 },
})
/** Boca arriba. */
export const lying = preset({
  camera: { azimuth: -58, polar: 70, focus: 50, size: 340 },
  toeOut: 6,
  neckLift: 4,
  width: { knee: 17, ankle: 17, elbow: 46, wrist: 48 },
})
/** Boca abajo o a cuatro patas. */
export const onAllFours = preset({
  camera: { azimuth: -55, polar: 72, focus: 70, size: 340 },
  toeOut: 0,
  width: { knee: 16, ankle: 16, elbow: 34, wrist: 32 },
})
/** Visto de frente: lo que el dibujo no dice es cuánto avanza cada parte. */
export const facing = ({
  camera,
  forward,
  ...rest
}: Partial<Omit<Front, 'kind' | 'camera' | 'forward'>> & {
  camera?: Partial<Camera3d>
  forward?: Partial<Front['forward']>
} = {}): Depth => ({
  toeOut: 14,
  ...rest,
  kind: 'front',
  camera: { azimuth: -28, polar: 78, focus: 163, size: 385, ...camera },
  forward: { knee: 4, ankle: 0, elbow: -6, wrist: 4, ...forward },
})

/**
 * A cuatro patas el dibujo dejaba las manos algo en el aire: el tronco baja lo
 * justo para apoyarlas y el cuello lo compensa.
 */
export const lowered = (degrees: number): Extra => ({
  pelvis: [degrees, 0, 0],
  neck: [-degrees, 0, 0],
})

type Palms = NonNullable<Extra['palms']>
/** Las dos palmas hacia el mismo sitio; `x` es hacia dentro. */
export const palmsTo = (
  [x, y, z]: Vec3,
  on?: NonNullable<Palms['L']>['on'],
): Palms => ({
  L: { to: [-x, y, z], ...(on && { on }) },
  R: { to: [x, y, z], ...(on && { on }) },
})
/** Manos apoyadas a los lados de la cadera. */
export const ON_HIPS = palmsTo([1, 0, 0], 'pelvis')

export const HANDS_ON_HIPS: Extra = {
  palms: ON_HIPS,
  hands: {
    L: { on: 'pelvis', to: [29, 8, 8], bend: [1, 0.2, -0.4] },
    R: { on: 'pelvis', to: [-29, 8, 8], bend: [-1, 0.2, -0.4] },
  },
}

/** Manos sobre el abdomen. */
export const BELLY_HANDS: Extra = {
  palms: palmsTo([0, 0, -1], 'spine'),
  hands: {
    L: { on: 'spine', to: [11, 22, 24], bend: [1, -0.3, -0.4] },
    R: { on: 'spine', to: [-11, 22, 24], bend: [-1, -0.3, -0.4] },
  },
}

/** De 0 a 1 y vuelta, para lo que acompaña a una repetición. */
export const swell = (at: number) => Math.sin(Math.PI * at) ** 2
/** Como `swell`, con una pausa arriba. */
export const plateau = (at: number) => {
  const rise = Math.min(1, Math.max(0, swell(at) * 1.5))
  return rise * rise * (3 - 2 * rise)
}
