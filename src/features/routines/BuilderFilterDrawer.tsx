import { Button, Drawer, useOverlayState } from '@heroui/react'
import { useTranslation } from 'react-i18next'
import { FilterChip, FilterGroup } from '@/features/exercises/FilterChip'
import {
  BUILDER_EQUIPMENT,
  BUILDER_METHODS,
  BUILDER_REGIONS,
  activeBuilderFilterCount,
  type BuilderFilters,
} from './builder-filters'

export type BuilderFilterDrawerProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  filters: BuilderFilters
  onChange: (next: BuilderFilters) => void
  onClear: () => void
  resultCount: number
}

/**
 * Filtros del constructor en una hoja inferior, con el mismo patrón que la
 * biblioteca: pastillas sobre superficie, cambios en vivo y pie con el total.
 */
export function BuilderFilterDrawer({
  isOpen,
  onOpenChange,
  filters,
  onChange,
  onClear,
  resultCount,
}: BuilderFilterDrawerProps) {
  const { t } = useTranslation()
  const state = useOverlayState({
    isOpen,
    onOpenChange,
  })

  const toggle = <K extends keyof BuilderFilters>(
    key: K,
    value: BuilderFilters[K],
  ) => {
    onChange({
      ...filters,
      [key]: filters[key] === value ? 'all' : value,
    })
  }

  const count = activeBuilderFilterCount(filters)

  return (
    <Drawer state={state}>
      <Drawer.Backdrop>
        <Drawer.Content placement="bottom">
          <Drawer.Dialog className="flex max-h-[85vh] flex-col rounded-t-[28px] bg-surface p-0 outline-none">
            <Drawer.Handle className="pt-3" />
            <Drawer.Header className="flex items-center justify-between gap-3 px-5 pt-1 pb-2">
              <Drawer.Heading className="text-xl font-semibold tracking-tight">
                {t('exercises.filters.title')}
              </Drawer.Heading>
              <Drawer.CloseTrigger
                aria-label={t('exercises.dialog.close')}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-secondary text-muted"
              />
            </Drawer.Header>

            <Drawer.Body className="flex-1 overflow-y-auto px-5 pb-2">
              <FilterGroup label={t('exercises.filters.region')}>
                {BUILDER_REGIONS.map((region) => (
                  <FilterChip
                    key={region}
                    label={t(`enums.regions.${region}`)}
                    selected={filters.region === region}
                    onToggle={() => toggle('region', region)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.equipment')}>
                {BUILDER_EQUIPMENT.map((equipment) => (
                  <FilterChip
                    key={equipment}
                    label={t(`enums.equipment.${equipment}`)}
                    selected={filters.equipment === equipment}
                    onToggle={() => toggle('equipment', equipment)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.method')}>
                {BUILDER_METHODS.map((method) => (
                  <FilterChip
                    key={method}
                    label={t(`enums.methods.${method}`)}
                    selected={filters.method === method}
                    onToggle={() => toggle('method', method)}
                  />
                ))}
              </FilterGroup>
            </Drawer.Body>

            <Drawer.Footer className="flex gap-2.5 border-t border-border px-5 pt-4 pb-[calc(1rem+var(--app-safe-bottom))]">
              <Button
                variant="tertiary"
                isDisabled={count === 0}
                onPress={onClear}
                className="flex-1"
              >
                {t('exercises.filters.clear')}
              </Button>
              <Button
                variant="primary"
                onPress={() => onOpenChange(false)}
                className="flex-1"
              >
                {t('exercises.filters.apply', { count: resultCount })}
              </Button>
            </Drawer.Footer>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  )
}
