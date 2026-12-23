// PRUEBA DESECHABLE: escenario, luz y cámara.
import {
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { FlokiMesh } from '@/components/mascot3d/mesh-format'
import { buildFloki } from './model'
import { applyPose3d, type Exercise3d } from './motion'

export type Stats = {
  buildMs: number
  fps: number
  worst: number
  triangles: number
  calls: number
}

function ring(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')!
  pen.lineWidth = 11
  pen.strokeStyle = color
  pen.beginPath()
  pen.arc(64, 64, 52, 0, Math.PI * 2)
  pen.stroke()
  return new CanvasTexture(canvas)
}

export function createStage(
  canvas: HTMLCanvasElement,
  mesh: FlokiMesh,
  progressAt: () => number,
  options: { still: () => boolean; onStats: (stats: Stats) => void },
) {
  const started = performance.now()
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(26, 1, 50, 2500)
  const controls = new OrbitControls(camera, canvas)
  controls.enableZoom = false
  controls.enablePan = false
  controls.enableDamping = true
  controls.minPolarAngle = 0.35
  controls.maxPolarAngle = 1.52
  controls.autoRotateSpeed = 3

  scene.add(new HemisphereLight('#ffffff', '#cdd3ee', 1.85))
  const key = new DirectionalLight('#fffdf2', 1.6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 5
  key.shadow.bias = -0.0008
  key.shadow.normalBias = 2.5
  Object.assign(key.shadow.camera, {
    left: -190,
    right: 190,
    top: 230,
    bottom: -140,
    near: 50,
    far: 1000,
  })
  scene.add(key, key.target)

  const ground = new Mesh(
    new CircleGeometry(135, 72),
    new MeshStandardMaterial({ color: new Color('#a9dccb'), roughness: 1 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const floki = buildFloki(mesh)
  scene.add(floki.root)

  const texture = ring('#0a8f6b')
  const rings = Array.from({ length: 4 }, () => {
    const sprite = new Sprite(
      new SpriteMaterial({
        map: texture,
        depthTest: false,
        transparent: true,
        opacity: 0.85,
      }),
    )
    sprite.scale.setScalar(36)
    sprite.renderOrder = 10
    scene.add(sprite)
    return sprite
  })

  let exercise: Exercise3d | undefined
  let marksOn = true
  const frame = () => {
    if (!exercise) return
    const { azimuth, polar, focus, size } = exercise.camera
    const distance = size / 2 / Math.tan(MathUtils.degToRad(13))
    controls.target.set(0, focus, 0)
    camera.position
      .setFromSphericalCoords(
        distance * 1.06,
        MathUtils.degToRad(polar),
        MathUtils.degToRad(azimuth),
      )
      .add(controls.target)
    controls.update()
  }

  const resize = () => {
    const { clientWidth, clientHeight } = canvas.parentElement!
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / Math.max(1, clientHeight)
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas.parentElement!)
  resize()

  let buildMs = 0
  let previous = 0
  let since = 0
  let frames = 0
  let worst = 0
  const offset = new Vector3()
  let tailSide: 1 | -1 = 1
  const draw = (now: number, fixed?: number) => {
    if (!exercise) return
    const still = fixed !== undefined || options.still()
    const at = fixed ?? (still ? (exercise.clip.stillAt ?? 0) : progressAt())
    const beat = (now / 1000) % 3.9
    const blink = still || beat > 0.18 ? 0 : Math.sin((beat / 0.18) * Math.PI)
    const sway = still ? 0 : Math.sin(now / 520)
    // Con margen, para que no dude cuando la cámara está justo en medio.
    if (Math.abs(camera.position.x) > 60)
      tailSide = camera.position.x < 0 ? 1 : -1
    const marks = applyPose3d(
      floki,
      exercise.pose(at),
      { sway, blink, tailSide, snap: still },
      exercise.clip.highlightJoints,
    )
    rings.forEach((sprite, i) => {
      sprite.visible = marksOn && marks[i] !== undefined
      if (marks[i]) sprite.position.copy(marks[i])
    })
    controls.update()
    // La luz acompaña a la cámara para que la cara nunca quede en sombra.
    offset.subVectors(camera.position, controls.target).setY(0).normalize()
    key.position.set(
      offset.x * 330 - offset.z * 210,
      430,
      offset.z * 330 + offset.x * 210,
    )
    renderer.render(scene, camera)
  }
  let capped = false
  let last = 0
  const onFrame = (now: number) => {
    // Con margen: la pantalla no da el fotograma en el instante exacto.
    if (!exercise || (capped && now - last < 1000 / 30 - 4)) return
    last = now
    draw(now)
    if (!buildMs) buildMs = performance.now() - started

    if (previous) {
      frames += 1
      since += now - previous
      worst = Math.max(worst, now - previous)
      if (since >= 1000) {
        options.onStats({
          buildMs,
          fps: (frames * 1000) / since,
          worst,
          triangles: renderer.info.render.triangles,
          calls: renderer.info.render.calls,
        })
        frames = since = worst = 0
      }
    }
    previous = now
  }
  renderer.setAnimationLoop(onFrame)

  return {
    show(next: Exercise3d) {
      exercise = next
      frame()
    },
    resetView: frame,
    setSpin: (on: boolean) => {
      controls.autoRotate = on
    },
    setLevel(level: 'full' | 'light') {
      floki.setLevel(level)
      renderer.shadowMap.enabled = level === 'full'
      key.castShadow = level === 'full'
      capped = level === 'light'
    },
    /** Milisegundos por imagen esperando a la gráfica, sin límite de pantalla. */
    cost(): number {
      const gl = renderer.getContext()
      const pixel = new Uint8Array(4)
      const once = (i: number) => {
        draw(performance.now(), i / 40)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      }
      for (let i = 0; i < 5; i += 1) once(i)
      const from = performance.now()
      for (let i = 0; i < 40; i += 1) once(i)
      return (performance.now() - from) / 40
    },
    gpu(): string {
      const gl = renderer.getContext()
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return String(
        gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      )
    },
    setMarks: (on: boolean) => {
      marksOn = on
    },
    /** Solo para revisar la prueba: una foto desde un ángulo y un momento. */
    photo(
      next: Exercise3d,
      at: number,
      azimuth?: number,
      polar?: number,
      zoom = 1,
    ) {
      const before = exercise
      exercise = next
      frame()
      const offset = camera.position.clone().sub(controls.target)
      if (azimuth !== undefined && polar !== undefined)
        offset.setFromSphericalCoords(
          offset.length(),
          MathUtils.degToRad(polar),
          MathUtils.degToRad(azimuth),
        )
      if (zoom > 1) controls.target.y = 218
      camera.position.copy(controls.target).add(offset.divideScalar(zoom))
      controls.update()
      draw(0, at)
      const url = canvas.toDataURL()
      exercise = before
      frame()
      return url
    },
    dispose() {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      controls.dispose()
      floki.dispose()
      texture.dispose()
      for (const sprite of rings) sprite.material.dispose()
      ground.geometry.dispose()
      ground.material.dispose()
      renderer.dispose()
    },
  }
}
