import type { Prescription } from '../exercise/types'
import type { BodyRegion } from '../shared/taxonomy'

export type ActivityKind =
  'crossfit' | 'kickboxing' | 'mma' | 'hiking' | 'rest' | 'other'

export type ActivityContext = {
  kind: ActivityKind
  startsInMinutes: number
}

export type DailyCheckIn = {
  id: string
  createdAt: string
  stiffness: number
  fatigue: number
  pain: number
  painRegions: BodyRegion[]
  domsRegions: BodyRegion[]
  redFlags: string[]
  nextActivity?: ActivityContext
  availableMinutes: number
}

export type SessionItem = {
  exerciseId: string
  prescription: Prescription
}

export type CompletedSessionItem = SessionItem & {
  completedSets: number
  skipped: boolean
}

export type SessionFollowUp = {
  recordedAt: string
  pain: number
  stiffness: number
}

export type SessionLog = {
  id: string
  templateId?: string
  startedAt: string
  completedAt?: string
  plannedItems: SessionItem[]
  completedItems: CompletedSessionItem[]
  preCheckInId?: string
  postStiffness?: number
  postPain?: number
  usefulness?: number
  notes?: string
  followUp24h?: SessionFollowUp
}
