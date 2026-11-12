import { Modal, useOverlayState } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { useExerciseCatalog } from '@/app/providers/exerciseCatalog'
import { useRepositoriesOrNull } from '@/app/providers/persistence'
import {
  buildCustomExercise,
  type CustomExercise,
  type CustomExerciseDraft,
} from '@/domain/exercise/custom'
import { newId } from '@/lib/id'
import { nowIso } from '@/lib/time'
import { CustomExerciseForm } from './CustomExerciseForm'

export type CustomExerciseDialogProps = {
  isOpen: boolean
  onClose: () => void
  onCreated: (exercise: CustomExercise) => void
}

/** Alta de un ejercicio propio sin salir del constructor de rutinas. */
export function CustomExerciseDialog({
  isOpen,
  onClose,
  onCreated,
}: CustomExerciseDialogProps) {
  const { t } = useTranslation()
  const repositories = useRepositoriesOrNull()
  const catalog = useExerciseCatalog()
  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) onClose()
    },
  })

  async function save(draft: CustomExerciseDraft) {
    const exercise = buildCustomExercise(draft, {
      id: `custom-${newId()}`,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    })
    await repositories?.exercises.saveCustom(exercise)
    await catalog.reload()
    onCreated(exercise)
    onClose()
  }

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container placement="bottom" scroll="inside">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>{t('customExercises.newTitle')}</Modal.Heading>
              <Modal.CloseTrigger aria-label={t('exercises.dialog.close')} />
            </Modal.Header>
            <Modal.Body>
              <CustomExerciseForm onSubmit={save} onCancel={onClose} />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
