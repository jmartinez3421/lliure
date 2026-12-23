import type { ReactNode } from 'react'

export type TagTone = 'neutral' | 'accent' | 'secondary'

const TONES: Record<TagTone, string> = {
  neutral: 'bg-surface-secondary text-foreground',
  accent: 'bg-accent-soft text-accent',
  secondary: 'bg-brand-secondary/15 text-brand-secondary',
}

type TagProps = {
  tone?: TagTone
  children: ReactNode
}

/** Etiqueta pequeña y redonda. El color acompaña al texto, nunca lo sustituye. */
export function Tag({ tone = 'neutral', children }: TagProps) {
  return (
    <span
      className={[
        'inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-semibold',
        TONES[tone],
      ].join(' ')}
    >
      {children}
    </span>
  )
}
