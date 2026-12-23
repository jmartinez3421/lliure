import { useEffect, useMemo, useRef, useState } from 'react'
import { WOLF_CLIPS } from '@/components/mascot/clips'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { openStage } from '@/components/mascot3d/open-stage'
import { photoFingerprint } from '@/components/mascot3d/photo-fingerprint'
import { REVIEW_BATCHES } from './review-batches'
import { ReviewVerdict } from './ReviewVerdict'
import type { Seat, Shot, Stage } from '@/components/mascot3d/stage'
import { Select } from '@/components/ui/Select'
import { exercisesById } from '@/content'
import { exerciseClips } from '@/content/animations'
import { ARMORY } from '@/domain/gamification'
import {
  WOLF_EXPRESSIONS,
  type WolfAnimationClip,
  type WolfExpression,
  type WolfOutfit,
} from '@/domain/mascot/types'

// Herramienta interna: solo existe en desarrollo y no se traduce.

const EXERCISES = exerciseClips.filter((clip) => clip.depth)
const READY = [...EXERCISES, ...WOLF_CLIPS]
const MISSING = exerciseClips.filter((clip) => !clip.depth)
const MOMENTS = [0, 0.25, 0.5, 0.75] as const
/** Giros respecto a la vista del ejercicio. */
const ANGLES = [0, 60, 120] as const
const PHOTO = 360
/** Segundos por ejercicio y nivel que cuentan en la medida. */
const SECONDS = 6

/** Los que ya tienen 3D de una tanda; sin nombre, todos. */
const readyIn = (batch: string): readonly WolfAnimationClip[] => {
  const ids = REVIEW_BATCHES.find(({ name }) => name === batch)?.ids
  return ids
    ? ids.flatMap((id) => EXERCISES.find((clip) => clip.id === id) ?? [])
    : READY
}

const nameOf = (id: string) => exercisesById.get(id)?.name.es ?? id

const shotOf = (clip: WolfAnimationClip, change: Partial<Shot>): Shot => ({
  clip,
  mirror: false,
  paused: false,
  still: false,
  marks: true,
  turnable: true,
  floor: 'disc',
  ...change,
})

/** El clip entero con una sola cara. */
function withFace(
  clip: WolfAnimationClip,
  expression: WolfExpression | undefined,
): WolfAnimationClip {
  if (!expression) return clip
  const { depth } = clip
  return {
    ...clip,
    keyframes: clip.keyframes.map((frame) => ({ ...frame, expression })),
    ...(depth?.kind === 'own' && {
      depth: {
        ...depth,
        stances: depth.stances.map((stance) => ({ ...stance, expression })),
      },
    }),
  }
}

/** El clip parado en un momento y visto desde otro ángulo. */
function frozen(clip: WolfAnimationClip, at: number, turn = 0) {
  const { depth } = clip
  if (!depth) return clip
  const camera = { ...depth.camera, azimuth: depth.camera.azimuth + turn }
  return { ...clip, stillAt: at, depth: { ...depth, camera } }
}

type Row = { level: string; name: string; mean: number; low: number }

/** Imágenes dibujadas en cada segundo; el primero no cuenta. */
async function sample(stage: Stage): Promise<number[]> {
  const rates: number[] = []
  for (let second = 0; second <= SECONDS; second += 1) {
    const from = { at: performance.now(), frames: stage.inspect().frames }
    await new Promise((done) => setTimeout(done, 1000))
    const passed = (performance.now() - from.at) / 1000
    rates.push((stage.inspect().frames - from.frames) / passed)
  }
  return rates.slice(1)
}

function Action({
  onPress,
  disabled = false,
  children,
}: {
  onPress: () => void
  disabled?: boolean
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      className="min-h-11 rounded-full bg-surface-secondary px-4 text-sm font-semibold disabled:opacity-50"
    >
      {children}
    </button>
  )
}

export function Floki3dReviewPage() {
  const [id, setId] = useState(READY[0]!.id)
  const [batch, setBatch] = useState('')
  const shown = readyIn(batch)
  const next = () => {
    const index = shown.findIndex((item) => item.id === id)
    setId(shown[(index + 1) % shown.length]!.id)
    setPhotos([])
    setScrub(undefined)
  }
  const [expression, setExpression] = useState<WolfExpression>()
  const [outfit, setOutfit] = useState<WolfOutfit>({})
  const clip = useMemo(
    () =>
      withFace(
        READY.find((item) => item.id === id)!,
        expression,
      ),
    [id, expression],
  )
  const own = WOLF_CLIPS.some((item) => item.id === id)
  const [mirror, setMirror] = useState(false)
  const [scrub, setScrub] = useState<number>()
  const [stage, setStage] = useState<Stage>()
  const [status, setStatus] = useState('Cargando el 3D…')
  const [photos, setPhotos] = useState<readonly (string | undefined)[]>([])
  const [measuring, setMeasuring] = useState<string>()
  const [rows, setRows] = useState<readonly Row[]>([])
  const host = useRef<HTMLDivElement>(null)
  const seat = useRef<Seat | undefined>(undefined)

  const shot = useMemo(
    () =>
      shotOf(scrub === undefined ? clip : frozen(clip, scrub), {
        mirror,
        outfit,
        floor: own ? 'mat' : 'disc',
        still: scrub !== undefined,
      }),
    [clip, mirror, outfit, own, scrub],
  )

  useEffect(() => {
    let gone = false
    openStage().then(
      (opened) => {
        if (!gone) setStage(opened)
      },
      (error: unknown) => {
        if (!gone) setStatus(`Sin 3D: ${String(error)}`)
      },
    )
    return () => {
      gone = true
    }
  }, [])

  const latest = useRef(shot)
  useEffect(() => {
    latest.current = shot
    seat.current?.update(shot)
  }, [shot])

  useEffect(() => {
    if (!stage || !host.current) return
    seat.current = stage.sit(host.current, latest.current, (state) =>
      setStatus(
        state === 'off' ? 'Sin 3D en este aparato' : 'Arrastra para girar',
      ),
    )
    return () => {
      seat.current?.leave()
      seat.current = undefined
    }
  }, [stage])

  const shoot = () =>
    setPhotos(
      ANGLES.flatMap((turn) =>
        MOMENTS.map((at) =>
          stage?.snapshot(
            shotOf(frozen(clip, at, turn), { mirror, outfit, still: true }),
            PHOTO,
          ),
        ),
      ),
    )

  /** Fotos de fábrica: una por animación propia, sin accesorios. */
  const makePhotos = async () => {
    if (!stage) return
    // Con todo el detalle, vaya como vaya este navegador.
    stage.force('full')
    const picture = (item: WolfAnimationClip, outfit?: WolfOutfit) =>
      stage.snapshot(
        {
          ...shotOf(item, { still: true, marks: false, floor: 'shade' }),
          ...(outfit && { outfit }),
        },
        480,
      )
    const resting = WOLF_CLIPS.find(({ id }) => id === 'floki-idle-rebel')!
    const pictures = Object.fromEntries([
      ...WOLF_CLIPS.map((item) => [item.id, picture(item)] as const),
      ...ARMORY.flatMap(({ id, slot }) =>
        slot ? [[`worn/${id}`, picture(resting, { [slot]: id })] as const] : [],
      ),
    ])
    stage.force(undefined)
    const { default: mesh } =
      await import('@/components/mascot3d/floki.mesh?inline')
    const response = await fetch('/__floki/photos', {
      method: 'POST',
      body: JSON.stringify({
        photos: pictures,
        fingerprint: photoFingerprint(mesh),
      }),
    })
    setStatus(await response.text())
  }

  const measure = async () => {
    if (!stage) return
    setScrub(undefined)
    const found: Row[] = []
    for (const level of ['full', 'light'] as const) {
      const label = level === 'full' ? 'Completo' : 'Ligero'
      for (const item of [EXERCISES[0]!, WOLF_CLIPS[0]!, WOLF_CLIPS[3]!]) {
        setMeasuring(`${label} · ${nameOf(item.id)}`)
        stage.force(level)
        setId(item.id)
        const rates = await sample(stage)
        found.push({
          level: label,
          name: nameOf(item.id),
          mean: rates.reduce((sum, rate) => sum + rate, 0) / rates.length,
          low: Math.min(...rates),
        })
      }
    }
    stage.force(undefined)
    setMeasuring(undefined)
    setRows(found)
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
      <h1 className="font-display text-2xl">Revisión de Floki en 3D</h1>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Tanda
          <Select
            value={batch}
            onChange={(event) => {
              const next = event.target.value
              setBatch(next)
              setPhotos([])
              setId(readyIn(next)[0]?.id ?? READY[0]!.id)
            }}
          >
            <option value="">Todo</option>
            {REVIEW_BATCHES.map(({ name, ids }) => (
              <option key={name} value={name} disabled={!readyIn(name).length}>
                {`${name}: ${readyIn(name).length} de ${ids.length}`}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Ejercicio
          <Select
            value={id}
            onChange={(event) => {
              setId(event.target.value)
              setPhotos([])
            }}
          >
            {shown.map((item) => (
              <option key={item.id} value={item.id}>
                {nameOf(item.id)}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <figure className="flex flex-col gap-1">
          <div
            ref={host}
            className="aspect-square touch-pan-y overflow-hidden rounded-3xl bg-surface"
          />
          <figcaption className="text-center text-sm text-muted">
            {status}
          </figcaption>
        </figure>
        <ReviewVerdict key={id} id={id} onNext={next} />
        <figure className="flex flex-col gap-1">
          <div className="aspect-square overflow-hidden rounded-3xl bg-surface">
            {measuring ? null : (
              <WolfAnimation
                key={clip.id}
                clip={clip}
                mirror={mirror}
                outfit={outfit}
                progress={scrub}
                progressAt={() => seat.current?.progress() ?? 0}
                showHighlights
                className="h-full w-full"
              />
            )}
          </div>
          <figcaption className="text-center text-sm text-muted">
            Dibujo actual
          </figcaption>
        </figure>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Punto del movimiento
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={scrub ?? 0}
          onChange={(event) => setScrub(Number(event.target.value))}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Action
          onPress={() => setScrub(undefined)}
          disabled={scrub === undefined}
        >
          Reproducir
        </Action>
        <Action onPress={() => setMirror(!mirror)}>
          {mirror ? 'Lado derecho' : 'Lado izquierdo'}
        </Action>
        <Action onPress={() => seat.current?.turn()} disabled={!stage}>
          Girar
        </Action>
        <Action onPress={() => seat.current?.resetView()} disabled={!stage}>
          Vista inicial
        </Action>
        <Action onPress={shoot} disabled={!stage}>
          Fotos: 4 momentos, 3 ángulos
        </Action>
        <Action onPress={() => void makePhotos()} disabled={!stage}>
          Generar fotos de fábrica
        </Action>
        <Action
          onPress={() => void measure()}
          disabled={!stage || measuring !== undefined}
        >
          {measuring ? `Midiendo: ${measuring}` : 'Medir (un minuto)'}
        </Action>
      </div>

      {photos.length > 0 ? (
        <div className="grid grid-cols-4 gap-1" data-testid="photos">
          {photos.map((photo, index) => (
            <img
              key={index}
              src={photo}
              alt={`Momento ${MOMENTS[index % MOMENTS.length]}, ángulo ${ANGLES[Math.floor(index / MOMENTS.length)]}°`}
              className="w-full rounded-xl bg-surface"
            />
          ))}
        </div>
      ) : null}

      {rows.length > 0 ? (
        <table className="text-left text-sm tabular-nums" data-testid="report">
          <thead>
            <tr>
              <th>Nivel</th>
              <th>Ejercicio</th>
              <th>Media</th>
              <th>Peor segundo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.level}/${row.name}`}>
                <td>{row.level}</td>
                <td>{row.name}</td>
                <td>{row.mean.toFixed(0)}</td>
                <td>{row.low.toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      <details className="text-sm" open={own}>
        <summary className="min-h-11 content-center font-semibold">
          Expresión y accesorios
        </summary>
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Expresión
            <Select
              value={expression ?? ''}
              onChange={(event) =>
                setExpression(
                  WOLF_EXPRESSIONS.find((item) => item === event.target.value),
                )
              }
            >
              <option value="">La del movimiento</option>
              {WOLF_EXPRESSIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex flex-wrap gap-2">
            {ARMORY.map(({ id: item, slot }) =>
              slot ? (
                <button
                  key={item}
                  type="button"
                  aria-pressed={outfit[slot] === item}
                  onClick={() =>
                    setOutfit({
                      ...outfit,
                      [slot]: outfit[slot] === item ? undefined : item,
                    })
                  }
                  className={`min-h-11 rounded-full px-4 text-sm ${
                    outfit[slot] === item
                      ? 'bg-accent text-accent-foreground'
                      : 'bg-surface-secondary'
                  }`}
                >
                  {item}
                </button>
              ) : null,
            )}
          </div>
        </div>
      </details>

      <details className="text-sm">
        <summary className="min-h-11 content-center font-semibold">
          {`Sin parte 3D: ${MISSING.length} de ${exerciseClips.length}`}
        </summary>
        <ul className="columns-2 gap-4 text-muted">
          {MISSING.map((item) => (
            <li key={item.id}>{item.id}</li>
          ))}
        </ul>
      </details>
    </main>
  )
}
