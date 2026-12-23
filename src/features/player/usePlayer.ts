import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { sessionMinutes } from '@/domain/progress/metrics'
import { estimateRoutineMinutes } from '@/domain/routine/duration'
import type { RoutineItem } from '@/domain/routine/types'
import { buildSessionLog } from '@/domain/session/log'
import {
  abandon as abandonState,
  advance,
  begin,
  buildSteps,
  complete as completeState,
  pause as pauseState,
  previous as previousState,
  progress as progressOf,
  remainingMs,
  restore as restoreState,
  resume as resumeState,
  skip as skipState,
  type PersistedPlayer,
  type PlayerPlan,
  type PlayerState,
  type PlayerStep,
} from '@/domain/session/player'
import type {
  SessionLog,
  SkippedReason,
  SkippedReasonEntry,
  SubstitutionRecord,
} from '@/domain/session/types'
import { useAnalytics } from '@/hooks/useAnalytics'
import { useFeedback } from '@/hooks/useFeedback'
import { countdownSecond } from './countdown'
import { useKeepAwake } from './useKeepAwake'

const TICK_MS = 200

export type PostRatings = {
  postStiffness: number
  postPain: number
  usefulness: number
}

export type PlayerController = {
  state: PlayerState
  plan?: PlayerPlan
  steps: PlayerStep[]
  currentItem?: RoutineItem
  currentStep?: PlayerStep
  currentRemainingMs: number
  currentDurationMs: number
  progress: { index: number; total: number }
  canSubstitute: boolean
  canGoPrevious: boolean
  lastLog?: SessionLog
  start: (plan: PlayerPlan) => void
  restore: () => Promise<boolean>
  play: () => void
  pause: () => void
  previous: () => void
  skip: (reason?: SkippedReason) => void
  substitute: () => void
  complete: () => void
  abandon: (reason?: string) => void
  reset: () => void
  savePostRatings: (ratings: PostRatings) => Promise<void>
}

export function usePlayer(): PlayerController {
  const repositories = useRepositoriesOrNull()
  const { byId } = useExerciseCatalog()
  const track = useAnalytics()
  const [plan, setPlan] = useState<PlayerPlan | undefined>(undefined)
  const [state, setState] = useState<PlayerState>({ status: 'idle' })
  const [now, setNow] = useState(() =>
    typeof performance === 'undefined' ? 0 : performance.now(),
  )
  const [lastLog, setLastLog] = useState<SessionLog | undefined>(undefined)

  // Evita que la pantalla se apague mientras dura el entreno.
  useKeepAwake(state.status === 'running' || state.status === 'paused')

  const steps = useMemo(
    () => (plan ? buildSteps(plan.items, plan.restSeconds, plan.restMode) : []),
    [plan],
  )

  const planRef = useRef(plan)
  const stateRef = useRef(state)
  const stepsRef = useRef(steps)
  const feedbackStepRef = useRef(-1)
  const countdownRef = useRef('')
  const feedback = useFeedback()
  const startedAtRef = useRef<string>('')
  const substitutionsRef = useRef<SubstitutionRecord[]>([])
  const skippedReasonsRef = useRef<SkippedReasonEntry[]>([])
  const savedSessionRef = useRef<string | null>(null)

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

  // Tick de render mientras corre.
  useEffect(() => {
    if (state.status !== 'running') return
    const id = window.setInterval(() => setNow(clock()), TICK_MS)
    return () => window.clearInterval(id)
  }, [state.status, clock])

  // Auto-avance cuando se agota el paso (duración > 0).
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

  // Feedback (háptica/sonido) al cambiar de paso.
  useEffect(() => {
    if (state.status !== 'running') return
    if (state.stepIndex === feedbackStepRef.current) return
    feedbackStepRef.current = state.stepIndex
    const step = stepsRef.current[state.stepIndex]
    feedback({ sound: step?.isRest ? 'rest' : 'step', haptic: 20 })
  }, [state, feedback])

  // Tres, dos, uno: para cambiar de postura sin mirar la pantalla.
  useEffect(() => {
    if (state.status !== 'running') return
    const second = countdownSecond(
      remainingMs(state, stepsRef.current, now),
      stepsRef.current[state.stepIndex]?.durationMs ?? 0,
    )
    if (second === undefined) return
    const key = `${state.stepIndex}:${second}`
    if (countdownRef.current === key) return
    countdownRef.current = key
    feedback({ sound: 'countdown' })
  }, [state, now, feedback])

  const persist = useCallback(async () => {
    const current = stateRef.current
    const currentPlan = planRef.current
    if (!repositories || !currentPlan) return
    if (current.status !== 'running' && current.status !== 'paused') return
    const snapshot: PersistedPlayer = {
      plan: currentPlan,
      status: current.status,
      stepIndex: current.stepIndex,
      remainingMs: remainingMs(current, stepsRef.current, clock()),
      savedAtMs: Date.now(),
      records: current.records,
      substitutions: substitutionsRef.current,
      startedAt: startedAtRef.current,
    }
    await repositories.activeSession.save(snapshot).catch(() => undefined)
  }, [repositories, clock])

  // Persistir en cada cambio relevante.
  useEffect(() => {
    void persist()
  }, [state, plan, persist])

  // Persistir al pasar a segundo plano.
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === 'hidden') void persist()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility)
  }, [persist])

  // Al completar: guardar el SessionLog (una sola vez) y limpiar la sesión.
  useEffect(() => {
    if (state.status !== 'completed') return
    const currentPlan = planRef.current
    if (!currentPlan) return
    if (savedSessionRef.current === state.sessionId) return
    savedSessionRef.current = state.sessionId
    const log = buildSessionLog({
      plan: currentPlan,
      steps: stepsRef.current,
      records: state.records,
      substitutions: substitutionsRef.current,
      skippedReasons: skippedReasonsRef.current,
      startedAt: startedAtRef.current || new Date().toISOString(),
      completedAt: new Date().toISOString(),
    })
    setLastLog(log)
    if (repositories) {
      void repositories.sessions.save(log).catch(() => undefined)
      void repositories.activeSession.clear().catch(() => undefined)
    }
    track({ name: 'routine_completed', minutes: sessionMinutes(log) })
  }, [state, repositories, track])

  const start = useCallback(
    (nextPlan: PlayerPlan) => {
      feedbackStepRef.current = -1
      startedAtRef.current = new Date().toISOString()
      substitutionsRef.current = []
      skippedReasonsRef.current = []
      savedSessionRef.current = null
      setLastLog(undefined)
      setPlan(nextPlan)
      setNow(clock())
      setState(begin(nextPlan, clock()))
      track({
        name: 'routine_started',
        source: nextPlan.templateId ? 'routine' : 'today',
        minutes: estimateRoutineMinutes(nextPlan.items),
      })
    },
    [clock, track],
  )

  const restore = useCallback(async (): Promise<boolean> => {
    if (!repositories) return false
    const persisted = await repositories.activeSession
      .load()
      .catch(() => undefined)
    if (!persisted) return false
    const rebuilt = buildSteps(
      persisted.plan.items,
      persisted.plan.restSeconds,
      persisted.plan.restMode,
    )
    const restored = restoreState(persisted, rebuilt, clock(), Date.now())
    feedbackStepRef.current =
      restored.status === 'running' ? restored.stepIndex : -1
    substitutionsRef.current = persisted.substitutions ?? []
    skippedReasonsRef.current = []
    startedAtRef.current = persisted.startedAt ?? new Date().toISOString()
    savedSessionRef.current = null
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

  const skip = useCallback(
    (reason?: SkippedReason) => {
      if (reason) {
        const current = stateRef.current
        const currentPlan = planRef.current
        if (
          (current.status === 'running' || current.status === 'paused') &&
          currentPlan
        ) {
          const step = stepsRef.current[current.stepIndex]
          const item = step ? currentPlan.items[step.itemIndex] : undefined
          if (step && item && item.kind === 'exercise') {
            skippedReasonsRef.current = [
              ...skippedReasonsRef.current.filter(
                (entry) => entry.itemIndex !== step.itemIndex,
              ),
              { itemIndex: step.itemIndex, reason },
            ]
          }
        }
      }
      setState((current) => skipState(current, stepsRef.current, clock()))
    },
    [clock],
  )

  const previous = useCallback(() => {
    setState((current) => previousState(current, stepsRef.current, clock()))
  }, [clock])

  const complete = useCallback(() => {
    setState((current) => completeState(current, stepsRef.current, clock()))
  }, [clock])

  const abandon = useCallback(
    (reason?: string) => {
      const currentPlan = planRef.current
      setState((current) => abandonState(current, reason))
      void repositories?.activeSession.clear().catch(() => undefined)
      track({
        name: 'routine_abandoned',
        minutes: currentPlan ? estimateRoutineMinutes(currentPlan.items) : 0,
      })
    },
    [repositories, track],
  )

  const reset = useCallback(() => {
    substitutionsRef.current = []
    skippedReasonsRef.current = []
    savedSessionRef.current = null
    setPlan(undefined)
    setState({ status: 'idle' })
    void repositories?.activeSession.clear().catch(() => undefined)
  }, [repositories])

  const substitute = useCallback(() => {
    const currentPlan = planRef.current
    const current = stateRef.current
    if (
      !currentPlan ||
      (current.status !== 'running' && current.status !== 'paused')
    ) {
      return
    }
    const step = stepsRef.current[current.stepIndex]
    if (!step) return
    const item = currentPlan.items[step.itemIndex]
    if (!item || item.kind !== 'exercise') return
    const exercise = byId.get(item.exerciseId)
    const regressionId = exercise?.regressions[0]
    if (!regressionId) return
    const regression = byId.get(regressionId)
    if (!regression) return

    const items = currentPlan.items.slice()
    items[step.itemIndex] = {
      ...item,
      exerciseId: regressionId,
      prescription: regression.defaultPrescription,
    }
    const nextPlan = { ...currentPlan, items }
    const nextSteps = buildSteps(
      items,
      currentPlan.restSeconds,
      currentPlan.restMode,
    )
    const firstStep = Math.max(
      0,
      nextSteps.findIndex(
        (candidate) => candidate.itemIndex === step.itemIndex,
      ),
    )
    substitutionsRef.current = [
      ...substitutionsRef.current.filter(
        (entry) => entry.itemIndex !== step.itemIndex,
      ),
      {
        itemIndex: step.itemIndex,
        fromExerciseId: item.exerciseId,
        toExerciseId: regressionId,
      },
    ]
    // La sustitución reinicia ese item: se descartan sus registros previos.
    const records = current.records.filter(
      (record) => record.stepIndex < firstStep,
    )
    feedbackStepRef.current = -1
    setPlan(nextPlan)
    setNow(clock())
    setState({
      status: 'running',
      sessionId: nextPlan.sessionId,
      stepIndex: firstStep,
      stepStartedAtMs: clock(),
      records,
    })
    track({ name: 'exercise_substituted' })
  }, [byId, clock, track])

  const savePostRatings = useCallback(
    async (ratings: PostRatings) => {
      if (!lastLog || !repositories) return
      const updated: SessionLog = {
        ...lastLog,
        postStiffness: ratings.postStiffness,
        postPain: ratings.postPain,
        usefulness: ratings.usefulness,
      }
      setLastLog(updated)
      await repositories.sessions.save(updated).catch(() => undefined)
    },
    [lastLog, repositories],
  )

  const currentStep = currentStepOf(state, steps)
  const currentItem =
    plan && currentStep ? plan.items[currentStep.itemIndex] : undefined
  const currentExercise =
    currentItem && currentItem.kind === 'exercise'
      ? byId.get(currentItem.exerciseId)
      : undefined

  return {
    state,
    plan,
    steps,
    currentItem,
    currentStep,
    currentRemainingMs: remainingMs(state, steps, now),
    currentDurationMs: currentStep?.durationMs ?? 0,
    progress: progressOf(state, steps),
    canSubstitute: Boolean(
      currentExercise && currentExercise.regressions.length > 0,
    ),
    canGoPrevious:
      (state.status === 'running' || state.status === 'paused') &&
      state.stepIndex > 0,
    lastLog,
    start,
    restore,
    play,
    pause,
    previous,
    skip,
    substitute,
    complete,
    abandon,
    reset,
    savePostRatings,
  }
}

function currentStepOf(
  state: PlayerState,
  steps: PlayerStep[],
): PlayerStep | undefined {
  if (state.status === 'running' || state.status === 'paused') {
    return steps[state.stepIndex]
  }
  return undefined
}
