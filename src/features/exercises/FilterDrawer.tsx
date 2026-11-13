import { Button, Drawer, useOverlayState } from '@heroui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BodyMap } from '@/components/ui/BodyMap'
import type {
  MovementAction,
  MovementCapacity,
  SessionPhase,
} from '@/domain/sports'
import { sportCatalog, sportNameKey } from '@/domain/sports'
import type {
  BodyRegion,
  Equipment,
  Method,
  Sport,
} from '@/domain/shared/taxonomy'
import { activeFilterCount, type ExerciseFilters, type Impact } from './filters'
import { FilterChip, FilterGroup } from './FilterChip'

const REGIONS: BodyRegion[] = [
  'ankle-foot',
  'knee',
  'hip-adductors',
  'thoracic-spine',
  'shoulder-scapula',
  'wrist-elbow',
  'neck',
  'full-body',
]

const EQUIPMENT: Equipment[] = [
  'none',
  'wall',
  'band',
  'pvc',
  'bar',
  'bench',
  'box',
  'foam-roller',
  'kettlebell',
  'dumbbell',
  'chair',
  'towel',
  'slider',
  'mat',
  'pull-up-bar',
  'steps',
]

const IMPACTS: Impact[] = ['none', 'low', 'moderate', 'high']

export type FilterDrawerProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  filters: ExerciseFilters
  onChange: (next: ExerciseFilters) => void
  onClear: () => void
  resultCount: number
  methodOptions: Method[]
  sportOptions: Sport[]
  capacityOptions: MovementCapacity[]
  actionOptions: MovementAction[]
  phaseOptions: SessionPhase[]
}

/**
 * Panel de filtros de la biblioteca. Se abre como hoja inferior para quedar al
 * alcance del pulgar; los cambios se aplican en vivo y el pie muestra el
 * resultado real.
 */
export function FilterDrawer({
  isOpen,
  onOpenChange,
  filters,
  onChange,
  onClear,
  resultCount,
  methodOptions,
  sportOptions,
  capacityOptions,
  actionOptions,
  phaseOptions,
}: FilterDrawerProps) {
  const { t } = useTranslation()
  const [showBodyMap, setShowBodyMap] = useState(false)
  const state = useOverlayState({
    isOpen,
    onOpenChange,
  })

  const toggle = <K extends keyof ExerciseFilters>(
    key: K,
    value: ExerciseFilters[K] | 'all',
  ) => {
    onChange({
      ...filters,
      [key]: filters[key] === value ? 'all' : value,
    } as ExerciseFilters)
  }

  const count = activeFilterCount(filters)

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
                {REGIONS.map((region) => (
                  <FilterChip
                    key={region}
                    label={t(`enums.regions.${region}`)}
                    selected={filters.region === region}
                    onToggle={() => toggle('region', region)}
                  />
                ))}
                <FilterChip
                  label={t('exercises.filters.bodyMap')}
                  selected={showBodyMap}
                  onToggle={() => setShowBodyMap((current) => !current)}
                />
              </FilterGroup>
              {showBodyMap ? (
                <div className="pb-3">
                  <BodyMap
                    label={t('exercises.filters.bodyMap')}
                    selected={filters.region === 'all' ? [] : [filters.region]}
                    onToggle={(value, isSelected) =>
                      onChange({
                        ...filters,
                        region: isSelected ? value : 'all',
                      })
                    }
                  />
                </div>
              ) : null}

              <FilterGroup label={t('exercises.filters.sport')}>
                {sportOptions.map((sport) => (
                  <FilterChip
                    key={sport}
                    label={t(sportNameKey(sportCatalog, sport))}
                    selected={filters.sport === sport}
                    onToggle={() => toggle('sport', sport)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.method')}>
                {methodOptions.map((method) => (
                  <FilterChip
                    key={method}
                    label={t(`enums.methods.${method}`)}
                    selected={filters.method === method}
                    onToggle={() => toggle('method', method)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.equipment')}>
                {EQUIPMENT.map((equipment) => (
                  <FilterChip
                    key={equipment}
                    label={t(`enums.equipment.${equipment}`)}
                    selected={filters.equipment === equipment}
                    onToggle={() => toggle('equipment', equipment)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.capacity')}>
                {capacityOptions.map((capacity) => (
                  <FilterChip
                    key={capacity}
                    label={t(`enums.capacities.${capacity}`)}
                    selected={filters.capacity === capacity}
                    onToggle={() => toggle('capacity', capacity)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.action')}>
                {actionOptions.map((action) => (
                  <FilterChip
                    key={action}
                    label={t(`enums.actions.${action}`)}
                    selected={filters.action === action}
                    onToggle={() => toggle('action', action)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.phase')}>
                {phaseOptions.map((phase) => (
                  <FilterChip
                    key={phase}
                    label={t(`enums.phases.${phase}`)}
                    selected={filters.phase === phase}
                    onToggle={() => toggle('phase', phase)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.impact')}>
                {IMPACTS.map((impact) => (
                  <FilterChip
                    key={impact}
                    label={t(`enums.impacts.${impact}`)}
                    selected={filters.impact === impact}
                    onToggle={() => toggle('impact', impact)}
                  />
                ))}
              </FilterGroup>

              <FilterGroup label={t('exercises.filters.quick')}>
                <FilterChip
                  label={t('exercises.filters.favorites')}
                  selected={filters.favoritesOnly}
                  onToggle={() =>
                    onChange({
                      ...filters,
                      favoritesOnly: !filters.favoritesOnly,
                    })
                  }
                />
                <FilterChip
                  label={t('exercises.filters.myEquipment')}
                  selected={filters.onlyMyEquipment}
                  onToggle={() =>
                    onChange({
                      ...filters,
                      onlyMyEquipment: !filters.onlyMyEquipment,
                    })
                  }
                />
                <FilterChip
                  label={t('customExercises.mine')}
                  selected={filters.customOnly}
                  onToggle={() =>
                    onChange({ ...filters, customOnly: !filters.customOnly })
                  }
                />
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
