import { useReducedMotionConfig } from 'framer-motion'
import type { CSSProperties } from 'react'

const TONES = ['mint', 'amber', 'aurora', 'ember', 'glacier', 'berry'] as const

/** Reparto fijo: mismo confeti siempre, sin azar en el render. */
const PIECES = Array.from({ length: 26 }, (_, index) => ({
  tone: TONES[index % TONES.length]!,
  left: (index * 37) % 100,
  drift: ((index * 53) % 90) - 45,
  turn: 240 + ((index * 71) % 360),
  fall: 1_500 + ((index * 131) % 900),
  wait: (index * 47) % 420,
}))

/** Lluvia breve de papelitos, decorativa y de una sola vez. */
export function Confetti() {
  const reduced = useReducedMotionConfig()
  if (reduced) return null
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className={`tone-${piece.tone} confetti-piece absolute -top-4 h-3.5 w-2 rounded-[3px] bg-tone`}
          style={
            {
              left: `${piece.left}%`,
              '--dx': `${piece.drift}px`,
              '--turn': `${piece.turn}deg`,
              '--fall': `${piece.fall}ms`,
              '--wait': `${piece.wait}ms`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
