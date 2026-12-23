import type { Camera3d, Depth } from '../../domain/mascot/depth'

type Profile = Extract<Depth, { kind: 'profile' }>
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
