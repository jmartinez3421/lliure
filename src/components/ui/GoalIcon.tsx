import type { Goal } from '@/domain/shared/taxonomy'
import {
  BodyIcon,
  DumbbellIcon,
  LeafIcon,
  PathIcon,
  SunIcon,
  TargetIcon,
} from './icons'

const ICONS: Partial<Record<Goal, typeof BodyIcon>> = {
  'general-mobility': SunIcon,
  recovery: LeafIcon,
  'shoulder-flexion': DumbbellIcon,
  'shoulder-external-rotation': DumbbellIcon,
  'thoracic-extension': BodyIcon,
  'ankle-dorsiflexion': PathIcon,
}

/** Dibujo de cada objetivo. */
export function GoalIcon({
  goal,
  className,
}: {
  goal: Goal
  className?: string
}) {
  const Icon = ICONS[goal] ?? TargetIcon
  return <Icon className={className} />
}
