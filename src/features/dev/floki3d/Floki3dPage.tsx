// PRUEBA DESECHABLE: solo existe en desarrollo y no se traduce.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotionConfig } from 'framer-motion'
import { WolfAnimation } from '@/components/mascot/WolfAnimation'
import { loadMesh } from './load'
import { EXERCISES } from './motion'
import { createStage, type Stats } from './stage'

type Stage = ReturnType<typeof createStage>

/** Segundos que cuentan por ejercicio y nivel. */
const SECONDS = 6

type Row = {
  level: string
  name: string
  mean: number
  low: number
  cost: number
  /** Hubo un parón largo: la página no estaba delante. */
  hidden: boolean
  triangles: number
  buildMs: number
}

export function Floki3dPage() {
  const [id, setId] = useState(EXERCISES[0]!.id)
  const exercise = EXERCISES.find((item) => item.id === id)!
  const [spin, setSpin] = useState(false)
  const [marks, setMarks] = useState(true)
  const [scrub, setScrub] = useState<number>()
  const [stats, setStats] = useState<Stats>()
  const [error, setError] = useState<string>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = useState<Stage>()
  const [level, setLevel] = useState<'full' | 'light'>('full')
  const onStats = useRef<((stats: Stats) => void) | undefined>(undefined)
  const reduced = useReducedMotionConfig() ?? false
  const [running, setRunning] = useState<string>()
  const [report, setReport] = useState<{ rows: Row[]; gpu: string }>()

  // Un único reloj para los dos Flokis.
  const clock = useRef({
    from: 0,
    ms: 1,
    scrub: undefined as number | undefined,
  })
  const progressAt = useCallback(() => {
    const { from, ms, scrub: fixed } = clock.current
    return fixed ?? (performance.now() - from) / ms
  }, [])
  const still = useRef(reduced)

  useEffect(() => {
    still.current = reduced && scrub === undefined
    clock.current.scrub = scrub
  }, [reduced, scrub])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let created: Stage | undefined
    let gone = false
    loadMesh()
      .then((mesh) => {
        if (gone) return
        created = createStage(element, mesh, progressAt, {
          still: () => still.current,
          onStats: (next) => {
            setStats(next)
            onStats.current?.(next)
          },
        })
        Object.assign(window, { floki3d: created, floki3dExercises: EXERCISES })
        setStage(created)
      })
      .catch((cause: unknown) => setError(String(cause)))
    return () => {
      gone = true
      setStage(undefined)
      created?.dispose()
    }
  }, [progressAt])

  useEffect(() => {
    clock.current.from = performance.now()
    clock.current.ms = exercise.clip.cycleDurationMs
    stage?.show(exercise)
  }, [stage, exercise])
  useEffect(() => stage?.setSpin(spin), [stage, spin])
  useEffect(() => stage?.setMarks(marks), [stage, marks])
  useEffect(() => stage?.setLevel(level), [stage, level])

  /** Pasa por los tres ejercicios en los dos niveles, sin el dibujo al lado. */
  const measure = async () => {
    if (!stage) return
    setScrub(undefined)
    setSpin(false)
    const rows: Row[] = []
    for (const nextLevel of ['full', 'light'] as const)
      for (const item of EXERCISES) {
        setRunning(
          `${nextLevel === 'full' ? 'Completo' : 'Ligero'} · ${item.name}`,
        )
        setLevel(nextLevel)
        setId(item.id)
        const samples: Stats[] = []
        await new Promise<void>((done) => {
          onStats.current = (next) => {
            samples.push(next)
            if (samples.length > SECONDS) done()
          }
        })
        // El primer segundo incluye el cambio de ejercicio.
        const valid = samples.slice(1)
        rows.push({
          level: nextLevel === 'full' ? 'Completo' : 'Ligero',
          name: item.name,
          mean: valid.reduce((sum, { fps }) => sum + fps, 0) / valid.length,
          low: Math.min(...valid.map(({ fps }) => fps)),
          cost: stage.cost(),
          hidden: valid.some(({ worst }) => worst > 500),
          triangles: valid[0]!.triangles,
          buildMs: valid[0]!.buildMs,
        })
      }
    onStats.current = undefined
    setRunning(undefined)
    setLevel('full')
    setReport({ rows, gpu: stage.gpu() })
  }

  const chip = (label: string, on: boolean, press: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={on}
      onClick={press}
      className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
        on ? 'bg-accent text-accent-foreground' : 'bg-surface-secondary'
      }`}
    >
      {label}
    </button>
  )

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <h1 className="font-display text-2xl">Floki en 3D · prueba</h1>
      <div className="flex flex-wrap gap-2">
        {EXERCISES.map((item) =>
          chip(item.name, item.id === id, () => setId(item.id)),
        )}
      </div>
      <button
        type="button"
        disabled={!stage || running !== undefined}
        onClick={() => void measure()}
        className="min-h-12 rounded-2xl bg-accent px-4 font-semibold text-accent-foreground disabled:opacity-60"
      >
        {running ? `Midiendo: ${running}` : 'Medir (un minuto)'}
      </button>
      {report ? (
        <section className="flex flex-col gap-2 text-sm" data-testid="report">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr>
                <th>Nivel</th>
                <th>Ejercicio</th>
                <th>Media</th>
                <th>Peor seg.</th>
                <th>ms</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={`${row.level}/${row.name}`}>
                  <td>{row.level}</td>
                  <td>{row.name}</td>
                  <td>{row.mean.toFixed(0)}</td>
                  <td>{row.low.toFixed(0)}</td>
                  <td>{row.cost.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.rows.some((row) => row.hidden) ? (
            <p className="font-semibold text-danger">
              No vale: la página ha dejado de estar delante. Repite la medida.
            </p>
          ) : null}
          <p className="text-muted">
            Arranque {report.rows[0]!.buildMs.toFixed(0)} ms ·{' '}
            {(report.rows[0]!.triangles / 1000).toFixed(0)} y{' '}
            {(report.rows.at(-1)!.triangles / 1000).toFixed(0)} mil triángulos ·{' '}
            {report.gpu} · densidad {window.devicePixelRatio}
          </p>
        </section>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <figure className="order-2 flex flex-col gap-2 md:order-1">
          <div className="aspect-square overflow-hidden rounded-3xl bg-surface">
            {running ? null : (
              <WolfAnimation
                key={exercise.id}
                clip={exercise.clip}
                progressAt={progressAt}
                showHighlights={marks}
                className="h-full w-full"
              />
            )}
          </div>
          <figcaption className="text-center text-sm text-muted">
            Ahora
          </figcaption>
        </figure>
        <figure className="flex flex-col gap-2 md:order-2">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-surface">
            <canvas
              ref={canvas}
              className="absolute inset-0 h-full w-full touch-none"
            />
            {error ? <p className="p-4 text-danger">{error}</p> : null}
          </div>
          <figcaption className="text-center text-sm text-muted">
            En 3D: arrastra para girar
          </figcaption>
        </figure>
      </div>
      <p className="text-sm">{exercise.origin}</p>
      <div className="flex flex-wrap gap-2">
        {chip('Completo', level === 'full', () => setLevel('full'))}
        {chip('Ligero', level === 'light', () => setLevel('light'))}
        {chip('Girar solo', spin, () => setSpin(!spin))}
        {chip('Zonas', marks, () => setMarks(!marks))}
        {chip('Vista inicial', false, () => stage?.resetView())}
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
      {scrub === undefined
        ? null
        : chip('Reproducir', false, () => setScrub(undefined))}
      <p className="text-sm text-muted tabular-nums" data-testid="stats">
        {stats
          ? `${stats.fps.toFixed(0)} imágenes/s · peor fotograma ${stats.worst.toFixed(0)} ms · arranque ${stats.buildMs.toFixed(0)} ms · ${(stats.triangles / 1000).toFixed(0)} mil triángulos · ${stats.calls} dibujos`
          : 'Midiendo…'}
      </p>
    </main>
  )
}
