import { Button, Drawer, useOverlayState } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

type RoutineActionsDrawerProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  routineId: string
  routineName: string
  /** La página cierra el panel y abre el diálogo común de confirmación. */
  onRequestDelete: () => void
}

/**
 * Acciones de una rutina propia en un panel lateral: editar y eliminar. La
 * eliminación no se confirma aquí, sino en el diálogo común centrado.
 */
export function RoutineActionsDrawer({
  isOpen,
  onOpenChange,
  routineId,
  routineName,
  onRequestDelete,
}: RoutineActionsDrawerProps) {
  const { t } = useTranslation()
  const state = useOverlayState({ isOpen, onOpenChange })

  return (
    <Drawer state={state}>
      <Drawer.Backdrop>
        <Drawer.Content placement="right">
          <Drawer.Dialog className="flex h-full w-[min(86vw,22rem)] flex-col bg-surface p-0 outline-none">
            <Drawer.Header className="flex items-center justify-between gap-3 px-5 pt-5 pb-2">
              <div className="min-w-0">
                <Drawer.Heading className="text-xl font-semibold tracking-tight">
                  {t('routines.menu')}
                </Drawer.Heading>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {routineName}
                </p>
              </div>
              <Drawer.CloseTrigger
                aria-label={t('actions.close')}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-muted"
              />
            </Drawer.Header>

            <Drawer.Body className="flex flex-1 flex-col gap-2 px-5 pt-2 pb-[calc(1.25rem+var(--app-safe-bottom))]">
              <Link
                to={`/routines/${routineId}/edit`}
                className="flex min-h-12 items-center justify-center rounded-2xl bg-accent-soft px-4 text-sm font-semibold text-accent"
              >
                {t('routines.edit')}
              </Link>
              <Button
                variant="secondary"
                className="min-h-12 w-full rounded-2xl"
                onPress={onRequestDelete}
              >
                {t('routines.delete')}
              </Button>
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  )
}
