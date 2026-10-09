import type { Reminder } from '@/domain/profile/types'

export interface ReminderRepository {
  list(): Promise<Reminder[]>
  save(reminder: Reminder): Promise<void>
  remove(id: string): Promise<void>
}
