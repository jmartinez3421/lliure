import { decodeMesh, type FlokiMesh } from '@/components/mascot3d/mesh-format'
import url from '@/components/mascot3d/floki.mesh?url'

export async function loadMesh(): Promise<FlokiMesh> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`floki.mesh: ${response.status}`)
  return decodeMesh(new Uint8Array(await response.arrayBuffer()))
}
