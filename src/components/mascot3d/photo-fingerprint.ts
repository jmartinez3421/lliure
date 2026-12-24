import { WOLF_CLIPS } from '@/components/mascot/clips'

/** Huella de lo que sale en las fotos: la malla y las animaciones. */
export function photoFingerprint(mesh: string): string {
  const text = mesh + JSON.stringify(WOLF_CLIPS)
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
