import type { ReactNode } from 'react'
import { FlokiIdle } from '@/components/mascot/FlokiIdle'

type EmptyStateProps = {
  /** Qué falta, en una frase. */
  message: string
  /** Salida, si la hay. */
  action?: ReactNode
  mood?: 'rebel' | 'tired' | 'lotus'
}

/** Nada que enseñar todavía: Floki lo dice y ofrece la salida. */
export function EmptyState({ message, action, mood }: EmptyStateProps) {
  return (
    <div className="panel flex items-center gap-2 p-3 pr-4">
      <FlokiIdle photo mood={mood} className="w-24 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="text-sm">{message}</p>
        {action}
      </div>
    </div>
  )
}
