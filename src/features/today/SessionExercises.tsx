import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseInstructionsDialog } from '@/components/ui/ExerciseInstructionsDialog'
import { CaretDownIcon } from '@/components/ui/icons'
import type { RoutineExerciseItem } from '@/domain/routine/types'
import { ExerciseList } from './ExerciseList'

/** Lista plegada de una tarjeta de sesión; cada ejercicio abre su ficha. */
export function SessionExercises({
  items,
  showKey = 'today.exercises.show',
}: {
  items: RoutineExerciseItem[]
  /** Texto del botón plegado; dos tarjetas no pueden decir lo mismo. */
  showKey?: string
}) {
  const { t } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  if (items.length === 0) return null
  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-tone-edge px-4 text-[15px] font-semibold text-tone-paper"
      >
        <span>
          {open
            ? t('today.exercises.hide')
            : t(showKey, { count: items.length })}
        </span>
        <CaretDownIcon
          className={[
            'ml-auto h-3.5 w-3.5 transition-transform',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>
      {open ? (
        <div
          id={id}
          className="mt-2 rounded-2xl bg-surface px-3 text-foreground"
        >
          <ExerciseList items={items} onOpenExercise={setExerciseId} />
        </div>
      ) : null}
      <ExerciseInstructionsDialog
        exerciseId={exerciseId}
        onClose={() => setExerciseId(null)}
      />
    </div>
  )
}
