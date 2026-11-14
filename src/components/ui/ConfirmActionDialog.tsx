import { AlertDialog, Button } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

type ConfirmActionStatus = 'danger' | 'warning'

type ConfirmActionDialogProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  /** Título de la confirmación, ya traducido por el contexto que lo usa. */
  title: string
  /** Mensaje con las consecuencias reales de la acción. */
  message: string
  /** `danger` para borrados; `warning` para salidas que descartan progreso. */
  status?: ConfirmActionStatus
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => Promise<void> | void
}

/**
 * Confirmación común para acciones destructivas: modal centrado por encima de
 * cualquier panel, con un mensaje propio de cada contexto. Mientras se ejecuta
 * la acción los botones quedan deshabilitados para evitar dobles envíos.
 */
export function ConfirmActionDialog({
  isOpen,
  onOpenChange,
  title,
  message,
  status = 'danger',
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmActionDialogProps) {
  const { t } = useTranslation()
  const [pending, setPending] = useState(false)

  async function confirm() {
    setPending(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog isOpen={isOpen} onOpenChange={onOpenChange}>
      <AlertDialog.Backdrop isDismissable={false}>
        <AlertDialog.Container placement="center">
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Icon status={status} />
              <AlertDialog.Heading>{title}</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>{message}</AlertDialog.Body>
            <AlertDialog.Footer className="flex-col">
              <Button
                variant="danger"
                className="w-full"
                isDisabled={pending}
                onPress={() => void confirm()}
              >
                {confirmLabel ?? t('actions.delete')}
              </Button>
              <Button
                variant="tertiary"
                className="w-full"
                isDisabled={pending}
                onPress={() => onOpenChange(false)}
              >
                {cancelLabel ?? t('actions.cancel')}
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  )
}
