import { Drawer, Tabs, useOverlayState } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { PlusIcon } from '@/components/ui/icons'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { ExercisesPanel } from '@/features/exercises/ExercisesPanel'
import { ProgramsPanel } from '@/features/programs/ProgramsPanel'
import { RoutinesPanel } from '@/features/routines/RoutinesPanel'
import { EXPLORE_TABS, parseExploreTab } from './tabs'

const PANELS = {
  routines: RoutinesPanel,
  programs: ProgramsPanel,
  exercises: ExercisesPanel,
} as const

/** Rutinas, programas y ejercicios en una sola pantalla con pestañas. */
export function ExplorePage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const createState = useOverlayState({
    isOpen: creating,
    onOpenChange: setCreating,
  })
  const selected = parseExploreTab(params.get('tab'))

  return (
    <section className="tone-glacier flex flex-col gap-4">
      <ScreenHeader
        title={t('pages.explore.title')}
        action={
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="chip-key font-display text-tone-text"
          >
            <PlusIcon className="size-4" />
            {t('explore.create')}
          </button>
        }
      />

      <Tabs
        selectedKey={selected}
        onSelectionChange={(key) => {
          const tab = parseExploreTab(String(key))
          setParams(tab === 'routines' ? {} : { tab }, { replace: true })
        }}
      >
        <Tabs.ListContainer>
          <Tabs.List aria-label={t('explore.tabs')}>
            {EXPLORE_TABS.map((tab) => (
              <Tabs.Tab key={tab} id={tab} className="min-h-11">
                {t(`pages.${tab}.title`)}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        {EXPLORE_TABS.map((tab) => {
          const Panel = PANELS[tab]
          return (
            <Tabs.Panel key={tab} id={tab} className="px-0 pt-4">
              <Panel />
            </Tabs.Panel>
          )
        })}
      </Tabs>

      <Drawer state={createState}>
        <Drawer.Backdrop>
          <Drawer.Content placement="bottom">
            <Drawer.Dialog className="bg-surface">
              <Drawer.Header className="flex items-center justify-between gap-3">
                <Drawer.Heading className="font-display text-2xl">
                  {t('explore.create')}
                </Drawer.Heading>
                <Drawer.CloseTrigger
                  aria-label={t('actions.close')}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-muted"
                />
              </Drawer.Header>
              <Drawer.Body className="flex flex-col gap-3 pb-[calc(1rem+var(--app-safe-bottom))]">
                <Link
                  to="/routines/new"
                  className="button button--primary min-h-14 w-full"
                >
                  {t('routines.new')}
                </Link>
                <Link
                  to="/exercises/new"
                  className="button button--secondary min-h-14 w-full"
                >
                  {t('customExercises.new')}
                </Link>
              </Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>
    </section>
  )
}
