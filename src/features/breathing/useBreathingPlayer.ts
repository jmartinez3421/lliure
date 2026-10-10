import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  breathingLogFromRun,
  buildBreathingSteps,
  elapsedBreathingMs,
} from '@/domain/breathing/player'
import type {
  BreathPhase,
  BreathingPlan,
  BreathingSessionLog,
  BreathingStep,
  PersistedBreathing,
} from '@/domain/breathing/types'
import type { AppSettings } from '@/domain/profile/types'
import {
  abandon as abandonState,
  advance,
  begin,
  complete as completeState,
  pause as pauseState,
  progress as progressOf,
  remainingMs,
  restore as restoreState,
  resume as resumeState,
  type PlayerState,
} from '@/domain/session/player'
import { vibrate } from '@/infrastructure/haptics'
import { beep } from '@/infrastructure/media/beep'
import { nowIso } from '@/lib/time'
import { useKeepAwake } from '@/features/player/useKeepAwake'

const TICK_MS = 100

/** Pit distinto por fase para anticipar el cambio sin mirar la pantalla. */
const PHASE_BEEP: Record<BreathPhase, number> = {
  inhale: 660,
  'hold-in': 784,
  exhale: 440,
  'hold-out': 587,
}

/** Vibración por fase: algo más marcada al exhalar. */
const PHASE_VIBRATE_MS: Record<BreathPhase, number> = {
  inhale: 18,
  'hold-in': 12,
  exhale: 28,
  'hold-out': 12,
}

export type BreathingController = {
  state: PlayerState
  plan?: BreathingPlan
  steps: BreathingStep[]
  currentStep?: BreathingStep
  remainingMs: number
  durationMs: number
  elapsedMs: number
  progress: { index: number; total: number }
  lastLog?: BreathingSessionLog
  start: (plan: BreathingPlan) => void
  restore: () => Promise<boolean>
  play: () => void
  pause: () => void
  skip: () => void
  complete: () => void
  abandon: () => void
  reset: () => void
}

/**
 * Reproductor de respiración. Reutiliza la máquina pura del player de sesiones
 * (misma gestión de tiempos por timestamps) y guarda cada práctica, completa o
 * parcial, en el repositorio de respiración.
 */
export function useBreathingPlayer(): BreathingController {
  const repositories = useRepositoriesOrNull()
  const [plan, setPlan] = useState<BreathingPlan | undefined>(undefined)
  const [state, setState] = useState<PlayerState>({ status: 'idle' })
  const [now, setNow] = useState(() =>
    typeof performance === 'undefined' ? 0 : performance.now(),
  )
  const [lastLog, setLastLog] = useState<BreathingSessionLog | undefined>(
    undefined,
  )

  useKeepAwake(state.status === 'running' || state.status === 'paused')

  const steps = useMemo(
    () => (plan ? buildBreathingSteps(plan.pattern, plan.cycles) : []),
    [plan],
  )

  const planRef = useRef(plan)
  const stateRef = useRef(state)
  const stepsRef = useRef(steps)
  const settingsRef = useRef<AppSettings | undefined>(undefined)
  const feedbackStepRef = useRef(-1)
  const startedAtRef = useRef('')
  const loggedRef = useRef(false)

  useEffect(() => {
    planRef.current = plan
  }, [plan])
  useEffect(() => {
    stateRef.current = state
  }, [state])
  useEffect(() => {
    stepsRef.current = steps
  }, [steps])

  const clock = useCallback(
    () => (typeof performance === 'undefined' ? Date.now() : performance.now()),
    [],
  )

  useEffect(() => {
    if (!repositories) return
    void repositories.settings
      .get()
      .then((settings) => {
        settingsRef.current = settings
      })
      .catch(() => undefined)
  }, [repositories])

  useEffect(() => {
    if (state.status !== 'running') return
    const id = window.setInterval(() => setNow(clock()), TICK_MS)
    return () => window.clearInterval(id)
  }, [state.status, clock])

  useEffect(() => {
    if (state.status !== 'running') return
    const step = stepsRef.current[state.stepIndex]
    if (!step || step.durationMs <= 0) return
    const left = Math.max(
      0,
      step.durationMs - (clock() - state.stepStartedAtMs),
    )
    const timeout = window.setTimeout(() => {
      setState((current) => advance(current, stepsRef.current, clock()))
    }, left)
    return () => window.clearTimeout(timeout)
  }, [state, clock])

  useEffect(() => {
    if (state.status !== 'running') return
    if (state.stepIndex === feedbackStepRef.current) return
    feedbackStepRef.current = state.stepIndex
    const step = stepsRef.current[state.stepIndex]
    if (!step) return
    const settings = settingsRef.current
    // Sin ajustes guardados (p. ej. sin perfil) el feedback va activado.
    if (settings?.haptics ?? true) vibrate(PHASE_VIBRATE_MS[step.phase])
    if (settings?.sound ?? true) beep(PHASE_BEEP[step.phase])
  }, [state])

  // Persistir la respiración activa para poder restaurarla.
  const persist = useCallback(async () => {
    const current = stateRef.current
    const currentPlan = planRef.current
    if (!repositories || !currentPlan) return
    if (current.status !== 'running' && current.status !== 'paused') return
    const snapshot: PersistedBreathing = {
      plan: currentPlan,
      status: current.status,
      stepIndex: current.stepIndex,
      remainingMs: remainingMs(current, stepsRef.current, clock()),
      savedAtMs: Date.now(),
    }
    await repositories.activeBreathing.save(snapshot).catch(() => undefined)
  }, [repositories, clock])

  useEffect(() => {
    void persist()
  }, [state, plan, persist])

  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === 'hidden') void persist()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility)
  }, [persist])

  // Al completar: guardar la práctica una sola vez y limpiar la activa.
  useEffect(() => {
    if (state.status !== 'completed' || loggedRef.current) return
    loggedRef.current = true
    const currentPlan = planRef.current
    if (!currentPlan) return
    const log = breathingLogFromRun({
      plan: currentPlan,
      stepIndex: stepsRef.current.length,
      elapsedMs: elapsedBreathingMs(state, stepsRef.current, clock()),
      completed: true,
      startedAt: startedAtRef.current,
      nowIso: nowIso(),
    })
    if (!log) return
    setLastLog(log)
    void repositories?.breathing.saveSession(log).catch(() => undefined)
    void repositories?.activeBreathing.clear().catch(() => undefined)
  }, [state, repositories, clock])

  const start = useCallback(
    (nextPlan: BreathingPlan) => {
      feedbackStepRef.current = -1
      loggedRef.current = false
      startedAtRef.current = nowIso()
      setLastLog(undefined)
      setPlan(nextPlan)
      setNow(clock())
      setState(begin(nextPlan, clock()))
    },
    [clock],
  )

  const restore = useCallback(async (): Promise<boolean> => {
    if (!repositories) return false
    const persisted = await repositories.activeBreathing
      .load()
      .catch(() => undefined)
    if (!persisted) return false
    const rebuilt = buildBreathingSteps(
      persisted.plan.pattern,
      persisted.plan.cycles,
    )
    const restored = restoreState(persisted, rebuilt, clock(), Date.now())
    feedbackStepRef.current =
      restored.status === 'running' ? restored.stepIndex : -1
    loggedRef.current = false
    startedAtRef.current = nowIso()
    setPlan(persisted.plan)
    setNow(clock())
    setState(restored)
    return true
  }, [repositories, clock])

  const play = useCallback(() => {
    setState((current) => resumeState(current, stepsRef.current, clock()))
  }, [clock])

  const pause = useCallback(() => {
    setState((current) => pauseState(current, stepsRef.current, clock()))
  }, [clock])

  const skip = useCallback(() => {
    setState((current) => advance(current, stepsRef.current, clock()))
  }, [clock])

  const complete = useCallback(() => {
    setState((current) => completeState(current, stepsRef.current, clock()))
  }, [clock])

  // Al abandonar se registra la práctica parcial (minutos y ciclos hechos).
  const abandon = useCallback(() => {
    const currentPlan = planRef.current
    const current = stateRef.current
    if (!loggedRef.current && currentPlan) {
      const log = breathingLogFromRun({
        plan: currentPlan,
        stepIndex:
          current.status === 'running' || current.status === 'paused'
            ? current.stepIndex
            : 0,
        elapsedMs: elapsedBreathingMs(current, stepsRef.current, clock()),
        completed: false,
        startedAt: startedAtRef.current,
        nowIso: nowIso(),
      })
      if (log) {
        loggedRef.current = true
        setLastLog(log)
        void repositories?.breathing.saveSession(log).catch(() => undefined)
      }
    }
    setState((currentState) => abandonState(currentState))
    void repositories?.activeBreathing.clear().catch(() => undefined)
  }, [repositories, clock])

  const reset = useCallback(() => {
    loggedRef.current = false
    setPlan(undefined)
    setState({ status: 'idle' })
    setLastLog(undefined)
    void repositories?.activeBreathing.clear().catch(() => undefined)
  }, [repositories])

  const currentStep =
    state.status === 'running' || state.status === 'paused'
      ? steps[state.stepIndex]
      : undefined

  return {
    state,
    plan,
    steps,
    currentStep,
    remainingMs: remainingMs(state, steps, now),
    durationMs: currentStep?.durationMs ?? 0,
    elapsedMs: elapsedBreathingMs(state, steps, now),
    progress: progressOf(state, steps),
    lastLog,
    start,
    restore,
    play,
    pause,
    skip,
    complete,
    abandon,
    reset,
  }
}
