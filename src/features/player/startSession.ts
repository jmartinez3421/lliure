import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { DEFAULT_SET_REST_SECONDS } from '@/domain/profile/types'
import type { RoutineItem } from '@/domain/routine/types'
import type { PlayerPlan } from '@/domain/session/player'
import { useProfile } from '@/hooks/useProfile'
import { newId } from '@/lib/id'

export type SessionSource = {
  templateId?: string
  titleKey?: string
  restSeconds?: number
  restMode?: PlayerPlan['restMode']
  items: RoutineItem[]
}

/** Construye el plan del reproductor. Único punto para no duplicar lógica. */
export function buildPlayerPlan(source: SessionSource): PlayerPlan {
  return {
    sessionId: newId(),
    templateId: source.templateId,
    titleKey: source.titleKey,
    restSeconds: source.restSeconds,
    restMode: source.restMode,
    items: source.items,
  }
}

export function useStartSession() {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const restSeconds = profile?.setRestSeconds ?? DEFAULT_SET_REST_SECONDS

  return useCallback(
    (source: SessionSource) => {
      void navigate('/player', {
        state: {
          plan: buildPlayerPlan({
            restSeconds,
            ...source,
          }),
        },
      })
    },
    [navigate, restSeconds],
  )
}
