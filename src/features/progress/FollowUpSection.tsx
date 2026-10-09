import { Button } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import { pendingFollowUps } from '@/domain/progress/metrics'
import type { SessionLog } from '@/domain/session/types'
import { nowIso } from '@/lib/time'

type FollowUpSectionProps = {
  sessions: SessionLog[]
  nowMs: number
  onChanged: () => void
}

export function FollowUpSection({
  sessions,
  nowMs,
  onChanged,
}: FollowUpSectionProps) {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const [drafts, setDrafts] = useState<
    Record<string, { pain: number; stiffness: number }>
  >({})

  const pending = pendingFollowUps(sessions, new Date(nowMs))

  async function save(session: SessionLog) {
    if (!repositories) return
    const draft = drafts[session.id] ?? { pain: 0, stiffness: 0 }
    const updated: SessionLog = {
      ...session,
      followUp24h: {
        recordedAt: nowIso(),
        pain: draft.pain,
        stiffness: draft.stiffness,
      },
    }
    await repositories.sessions.save(updated).catch(() => undefined)
    onChanged()
  }

  if (pending.length === 0) {
    return (
      <div>
        <h2 className="text-lg font-medium">{t('progress.followUps.title')}</h2>
        <p className="text-sm text-muted">{t('progress.followUps.empty')}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-lg font-medium">{t('progress.followUps.title')}</h2>
      <ul className="flex flex-col gap-2">
        {pending.map((session) => {
          const draft = drafts[session.id] ?? { pain: 0, stiffness: 0 }
          return (
            <li
              key={session.id}
              className="flex flex-wrap items-end gap-3 rounded border border-border p-3 text-sm"
            >
              <span className="text-muted">
                {session.completedAt
                  ? new Date(session.completedAt).toLocaleDateString()
                  : session.id}
              </span>
              <label className="flex flex-col gap-1">
                <span className="text-xs">{t('progress.followUps.pain')}</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={draft.pain}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [session.id]: {
                        ...draft,
                        pain: Number(event.target.value),
                      },
                    }))
                  }
                  className="w-16 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs">
                  {t('progress.followUps.stiffness')}
                </span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={draft.stiffness}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [session.id]: {
                        ...draft,
                        stiffness: Number(event.target.value),
                      },
                    }))
                  }
                  className="w-16 rounded border border-field-border bg-surface px-2 py-1 text-foreground"
                />
              </label>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => void save(session)}
              >
                {t('progress.followUps.save')}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
