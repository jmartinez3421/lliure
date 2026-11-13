import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/app/i18n'
import type { RoutineExerciseItem } from '@/domain/routine/types'
import { ExerciseList } from '@/features/today/ExerciseList'

const items: RoutineExerciseItem[] = [
  {
    kind: 'exercise',
    exerciseId: 'cat-camel',
    prescription: {
      mode: 'reps',
      sets: 1,
      value: 6,
      unit: 'reps',
      perSide: false,
    },
  },
  {
    kind: 'exercise',
    exerciseId: 'knee-to-wall',
    prescription: {
      mode: 'duration',
      sets: 1,
      value: 30,
      unit: 'seconds',
      perSide: true,
    },
  },
]

describe('ExerciseList', () => {
  it('renders every exercise and delegates the instructions dialog', async () => {
    await i18n.changeLanguage('es')
    const onOpenExercise = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <ExerciseList items={items} onOpenExercise={onOpenExercise} />
      </I18nextProvider>,
    )

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    const catCamel = screen.getAllByRole('button', {
      name: /^Ver instrucciones de /,
    })[0]!
    await userEvent.click(catCamel)
    expect(onOpenExercise).toHaveBeenCalledWith('cat-camel')
  })

  it('shows the summary only when requested', async () => {
    await i18n.changeLanguage('es')
    const summary =
      'Movilización segmentaria de la columna en flexión y extensión.'
    const { unmount } = render(
      <I18nextProvider i18n={i18n}>
        <ExerciseList items={items} onOpenExercise={() => {}} showSummary />
      </I18nextProvider>,
    )
    expect(screen.getByText(summary)).toBeInTheDocument()
    unmount()

    render(
      <I18nextProvider i18n={i18n}>
        <ExerciseList items={items} onOpenExercise={() => {}} />
      </I18nextProvider>,
    )
    expect(screen.queryByText(summary)).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })
})
