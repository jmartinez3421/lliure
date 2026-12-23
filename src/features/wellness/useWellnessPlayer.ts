import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  elapsedAt,
  finish as finishRun,
  pause as pauseRun,
  restore as restoreRun,
  resume as resumeRun,
  start as startRun,
  wellnessLogFromRun,
  type WellnessRun,
} from '@/domain/wellness/player'
import {
  segmentAt,
  type WellnessSegment,
  type WellnessTimeline,
} from '@/domain/wellness/timeline'
import type {
  PersistedWellness,
  WellnessConfig,
  WellnessSessionLog,
} from '@/domain/wellness/types'
import { useKeepAwake } from '@/features/player/useKeepAwake'
import {
  createWellnessAudio,
  type WellnessAudio,
} from '@/infrastructure/audio/wellnessAudio'
import { stopSpeaking } from '@/infrastructure/audio/speech'
import { vibrate } from '@/infrastructure/haptics'
import { nowIso } from '@/lib/time'
import { timelineFor } from './timeline'

const TICK_MS = 100
/** Cada cuánto se guarda el avance mientras corre. */
const SAVE_MS = 5_000

const clock = () => performance.now()

type Practice = {
  config: WellnessConfig
  timeline: WellnessTimeline
  startedAt: string
}

export type WellnessPlayer = {
  practice?: Practice
  run?: WellnessRun
  elapsedMs: number
  segment?: WellnessSegment
  /** Tiempo exacto, para animar sin renderizar. */
  elapsedNow: () => number
  /** Registro de la práctica terminada, si llegó a contar. */
  log?: WellnessSessionLog
  start: (config: WellnessConfig) => void
  restore: (snapshot: PersistedWellness) => void
  pause: () => void
  resume: () => void
  /** Termina antes de tiempo y guarda lo hecho. */
  stop: () => void
}

/**
 * Reproductor de Calma. El tiempo sale siempre de marcas del reloj; sonido, voz
 * y vibración se disparan al entrar en cada tramo.
 */
export function useWellnessPlayer(
  /** Lee en voz alta la indicación de un tramo. */
  onCue: (cue: string, config: WellnessConfig) => void,
): WellnessPlayer {
  const repositories = useRepositoriesOrNull()
  const [practice, setPractice] = useState<Practice | undefined>(undefined)
  const [run, setRun] = useState<WellnessRun | undefined>(undefined)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [log, setLog] = useState<WellnessSessionLog | undefined>(undefined)

  const runRef = useRef(run)
  const practiceRef = useRef(practice)
  const onCueRef = useRef(onCue)
  const audioRef = useRef<WellnessAudio | undefined>(undefined)
  const announcedRef = useRef(-1)
  useEffect(() => {
    onCueRef.current = onCue
  }, [onCue])

  const running = run?.status === 'running'
  useKeepAwake(run !== undefined && run.status !== 'finished')

  const update = useCallback((next: WellnessRun) => {
    runRef.current = next
    setRun(next)
    setElapsedMs(elapsedAt(next, clock()))
  }, [])

  const save = useCallback(() => {
    const current = runRef.current
    const active = practiceRef.current
    if (!current || !active || current.status === 'finished') return
    repositories?.activeWellness
      .save({
        config: active.config,
        startedAt: active.startedAt,
        elapsedMs: elapsedAt(current, clock()),
      })
      .catch(() => undefined)
  }, [repositories])

  const end = useCallback(
    (completed: boolean) => {
      const current = runRef.current
      const active = practiceRef.current
      if (!current || !active || current.status === 'finished') return
      const finished = finishRun(current, clock())
      const elapsed = completed ? active.timeline.totalMs : finished.baseMs
      update({ status: 'finished', baseMs: elapsed })
      audioRef.current?.stopAmbient()
      stopSpeaking()
      if (completed && active.timeline.endBell) {
        if (active.config.options?.bells ?? true) audioRef.current?.bell()
      }
      const entry = wellnessLogFromRun({
        config: active.config,
        startedAt: active.startedAt,
        now: nowIso(),
        elapsedMs: elapsed,
        completed,
      })
      setLog(entry)
      if (entry) {
        repositories?.wellness.saveSession(entry).catch(() => undefined)
      }
      repositories?.activeWellness.clear().catch(() => undefined)
    },
    [repositories, update],
  )

  const announce = useCallback((segment: WellnessSegment) => {
    const active = practiceRef.current
    if (!active) return
    const { options } = active.config
    const bells = options?.bells ?? true
    if (segment.bell && bells) {
      audioRef.current?.bell(segment.startMs > 0)
    }
    if (segment.phase) {
      if (bells) audioRef.current?.phase(segment.phase)
      if (options?.haptics ?? true) {
        vibrate(segment.phase === 'exhale' ? 28 : 14)
      }
    } else if (segment.bell && (options?.haptics ?? true)) {
      vibrate(20)
    }
    if (segment.cue) onCueRef.current(segment.cue, active.config)
  }, [])

  const begin = useCallback(
    (next: Practice, nextRun: WellnessRun) => {
      practiceRef.current = next
      setPractice(next)
      setLog(undefined)
      update(nextRun)
      audioRef.current ??= createWellnessAudio()
    },
    [update],
  )

  const start = useCallback(
    (config: WellnessConfig) => {
      const timeline = timelineFor(config)
      if (!timeline) return
      announcedRef.current = -1
      begin({ config, timeline, startedAt: nowIso() }, startRun(clock()))
      save()
    },
    [begin, save],
  )

  const restore = useCallback(
    (snapshot: PersistedWellness) => {
      const timeline = timelineFor(snapshot.config)
      if (!timeline) return
      // El tramo a medias ya se anunció antes de salir.
      announcedRef.current = segmentAt(timeline.segments, snapshot.elapsedMs)
      begin(
        { config: snapshot.config, timeline, startedAt: snapshot.startedAt },
        restoreRun(snapshot),
      )
    },
    [begin],
  )

  const pause = useCallback(() => {
    if (runRef.current) update(pauseRun(runRef.current, clock()))
    stopSpeaking()
    save()
  }, [update, save])

  const resume = useCallback(() => {
    if (runRef.current) update(resumeRun(runRef.current, clock()))
  }, [update])

  // Reloj: avanza, anuncia el tramo nuevo y termina a su hora.
  useEffect(() => {
    if (!running || !practice) return
    const { segments, totalMs } = practice.timeline
    const tick = () => {
      const current = runRef.current
      if (!current) return
      const elapsed = elapsedAt(current, clock())
      if (elapsed >= totalMs) {
        end(true)
        return
      }
      setElapsedMs(elapsed)
      const index = segmentAt(segments, elapsed)
      if (index !== announcedRef.current) {
        announcedRef.current = index
        announce(segments[index]!)
      }
    }
    tick()
    const ticker = window.setInterval(tick, TICK_MS)
    const saver = window.setInterval(save, SAVE_MS)
    if (practice.config.options?.ambient) audioRef.current?.startAmbient()
    return () => {
      window.clearInterval(ticker)
      window.clearInterval(saver)
      audioRef.current?.stopAmbient()
    }
  }, [running, practice, end, announce, save])

  // Guardar al salir o al pasar a segundo plano, para poder retomarla.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') save()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      save()
    }
  }, [save])
  useEffect(
    () => () => {
      stopSpeaking()
      audioRef.current?.dispose()
      audioRef.current = undefined
    },
    [],
  )

  const elapsedNow = useCallback(
    () => (runRef.current ? elapsedAt(runRef.current, clock()) : 0),
    [],
  )
  const segment = useMemo(
    () =>
      practice?.timeline.segments[
        segmentAt(practice.timeline.segments, elapsedMs)
      ],
    [practice, elapsedMs],
  )

  return {
    practice,
    run,
    elapsedMs,
    segment,
    elapsedNow,
    log,
    start,
    restore,
    pause,
    resume,
    stop: useCallback(() => end(false), [end]),
  }
}
