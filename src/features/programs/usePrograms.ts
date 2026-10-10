import { useCallback, useEffect, useState } from 'react'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { programs } from '@/content'
import type { ProgramEnrollment } from '@/domain/program/types'
import type { Weekday } from '@/domain/profile/types'
import type { SessionLog } from '@/domain/session/types'
import { nowIso } from '@/lib/time'

/** Estado de la inscripción activa en un programa y acciones sobre ella. */
export function usePrograms() {
  const repositories = useRepositoriesOrNull()
  const [enrollment, setEnrollment] = useState<ProgramEnrollment | undefined>(
    undefined,
  )
  const [sessions, setSessions] = useState<SessionLog[]>([])
  const [loaded, setLoaded] = useState(repositories === undefined)

  const reload = useCallback(() => {
    if (!repositories) return
    Promise.all([
      repositories.program.get().catch(() => undefined),
      repositories.sessions.list().catch(() => []),
    ]).then(([current, list]) => {
      setEnrollment(current)
      setSessions(list)
      setLoaded(true)
    })
  }, [repositories])

  useEffect(() => {
    reload()
  }, [reload])

  const start = useCallback(
    async (programId: string, days: Weekday[]) => {
      const program = programs.find((item) => item.id === programId)
      if (!repositories || !program) return
      const next: ProgramEnrollment = {
        id: `enroll-${programId}`,
        programId,
        programVersion: program.version,
        startedAt: nowIso(),
        days,
      }
      setEnrollment(next)
      await repositories.program.save(next).catch(() => undefined)
    },
    [repositories],
  )

  const setPaused = useCallback(
    async (paused: boolean) => {
      if (!repositories || !enrollment) return
      const next: ProgramEnrollment = {
        ...enrollment,
        pausedAt: paused ? nowIso() : undefined,
      }
      setEnrollment(next)
      await repositories.program.save(next).catch(() => undefined)
    },
    [repositories, enrollment],
  )

  const leave = useCallback(async () => {
    setEnrollment(undefined)
    await repositories?.program.clear().catch(() => undefined)
  }, [repositories])

  return {
    enrollment,
    sessions,
    loaded,
    start,
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    leave,
    reload,
  }
}
