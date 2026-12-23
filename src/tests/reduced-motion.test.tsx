import { render } from '@testing-library/react'
import { MotionConfig } from 'framer-motion'
import { expect, it } from 'vitest'
import { BreathHalo } from '@/features/wellness/BreathHalo'

it('el orbe respeta «Reducir movimiento» de los ajustes de la app', () => {
  const markup = (reducedMotion: 'always' | 'never') =>
    render(
      <MotionConfig reducedMotion={reducedMotion}>
        <BreathHalo phase="inhale" durationMs={4000} active />
      </MotionConfig>,
    ).container.innerHTML
  expect(markup('always')).not.toBe(markup('never'))
})
