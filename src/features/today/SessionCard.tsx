import type { ReactNode } from 'react'
import { toneClass, type Tone } from '@/components/ui/tones'

type SessionCardProps = {
  tone: Tone
  kicker: string
  title: string
  meta: string
  children: ReactNode
}

/** La sesión de hoy a todo color; la única con acción primaria en Senda. */
export function SessionCard({
  tone,
  kicker,
  title,
  meta,
  children,
}: SessionCardProps) {
  return (
    <section
      className={`${toneClass(tone)} block-tone flex flex-col gap-3.5 p-4 pt-3`}
    >
      <div>
        <p className="pl-16 font-display text-sm">{kicker}</p>
        <h2 className="mt-2 text-2xl leading-tight text-balance">{title}</h2>
        <p className="mt-0.5 text-[15px] font-medium">{meta}</p>
      </div>
      {children}
    </section>
  )
}
