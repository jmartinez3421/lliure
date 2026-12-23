import { Modal, useOverlayState } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DailyCheckIn } from '@/domain/session/types'
import { CheckInForm } from './CheckInForm'
import { CheckInSummary } from './CheckInSummary'

/** `detail`: resumen o formulario breve. `pain`: formulario con zonas. */
export type CheckInSheetMode = 'detail' | 'pain'

type CheckInSheetProps = {
  isOpen: boolean
  /** Se conserva al cerrar para no cambiar el contenido mientras se anima. */
  mode: CheckInSheetMode
  onClose: () => void
  checkIn?: DailyCheckIn
  history?: DailyCheckIn[]
  availableMinutesDefault: number
  onSubmit: (checkIn: DailyCheckIn) => void
}

/** Hoja con el check-in completo o con el resumen del día y su edición. */
export function CheckInSheet({
  isOpen,
  mode,
  onClose,
  checkIn,
  history,
  availableMinutesDefault,
  onSubmit,
}: CheckInSheetProps) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)

  function close() {
    setEditing(false)
    onClose()
  }

  const state = useOverlayState({
    isOpen,
    onOpenChange: (open) => {
      if (!open) close()
    },
  })
  const showSummary = Boolean(checkIn) && mode === 'detail' && !editing

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container placement="bottom" scroll="inside">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>
                {showSummary
                  ? t('today.checkIn.title')
                  : t('today.checkIn.sheet')}
              </Modal.Heading>
              <Modal.CloseTrigger aria-label={t('exercises.dialog.close')} />
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-4">
              {showSummary && checkIn ? (
                <CheckInSummary
                  checkIn={checkIn}
                  history={history}
                  onEdit={() => setEditing(true)}
                />
              ) : (
                <CheckInForm
                  availableMinutesDefault={availableMinutesDefault}
                  initial={checkIn}
                  compact={!checkIn && mode !== 'pain'}
                  onSubmit={(next) => {
                    onSubmit(next)
                    close()
                  }}
                  onCancel={() => {
                    if (editing) setEditing(false)
                    else close()
                  }}
                />
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
