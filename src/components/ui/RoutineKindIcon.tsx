import type { RoutineKind } from '@/domain/routine/types'
import type { BodyRegion } from '@/domain/shared/taxonomy'
import { RegionIcon } from './RegionIcon'
import {
  BoltIcon,
  DumbbellIcon,
  FlameIcon,
  LeafIcon,
  MoonIcon,
  PathIcon,
  SunIcon,
  TargetIcon,
} from './icons'

const ICONS = {
  morning: SunIcon,
  night: MoonIcon,
  'pre-workout': BoltIcon,
  'pre-crossfit': DumbbellIcon,
  'pre-combat': FlameIcon,
  'post-workout': LeafIcon,
  focus: TargetIcon,
  recovery: LeafIcon,
  mobility: PathIcon,
  universal: BoltIcon,
} as const satisfies Record<RoutineKind, unknown>

/** Dibujo de cada tipo de rutina. */
export function RoutineKindIcon({
  kind,
  region,
  className,
}: {
  kind: RoutineKind
  /** Las rutinas de zona señalan la suya. */
  region?: BodyRegion
  className?: string
}) {
  if (kind === 'focus' && region) {
    return <RegionIcon region={region} className={className} />
  }
  const Icon = ICONS[kind]
  return <Icon className={className} />
}
