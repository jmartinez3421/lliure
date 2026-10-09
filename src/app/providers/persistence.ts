import { createContext, useContext } from 'react'
import type { Repositories } from '@/infrastructure/persistence'

export type PersistenceStatus =
  'initializing' | 'ready' | 'error' | 'unavailable'

export type PersistenceContextValue = {
  repositories?: Repositories
  status: PersistenceStatus
  error?: Error
}

export const PersistenceContext = createContext<PersistenceContextValue | null>(
  null,
)

export function usePersistence(): PersistenceContextValue {
  const context = useContext(PersistenceContext)
  if (!context) {
    throw new Error('usePersistence must be used within a PersistenceProvider')
  }
  return context
}

export function useRepositories(): Repositories {
  const { repositories } = usePersistence()
  if (!repositories) {
    throw new Error('Repositories are not available yet')
  }
  return repositories
}

export function useRepositoriesOrNull(): Repositories | undefined {
  return usePersistence().repositories
}
