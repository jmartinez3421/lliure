import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { contentManifest } from '@/content'
import {
  createRepositories,
  initializePersistence,
  LliureDatabase,
  type Repositories,
} from '@/infrastructure/persistence'
import { PersistenceContext, type PersistenceStatus } from './persistence'

type PersistenceProviderProps = {
  children: ReactNode
  /** Permite inyectar repositorios en tests; si falta, usa Dexie. */
  repositories?: Repositories
  contentVersion?: string
}

export function PersistenceProvider({
  children,
  repositories: provided,
  contentVersion = contentManifest.version,
}: PersistenceProviderProps) {
  // Dexie lanza en el constructor si no hay IndexedDB: no lo instanciamos en ese caso.
  const [localDb] = useState(() => {
    if (provided) return null
    if (typeof indexedDB === 'undefined') return null
    return new LliureDatabase()
  })

  const repositories = useMemo<Repositories | undefined>(() => {
    if (provided) return provided
    if (!localDb) return undefined
    return createRepositories(localDb)
  }, [provided, localDb])

  const [status, setStatus] = useState<PersistenceStatus>(
    provided ? 'ready' : localDb ? 'initializing' : 'unavailable',
  )
  const [error, setError] = useState<Error | undefined>(undefined)

  useEffect(() => {
    if (provided || !localDb) return

    let active = true
    initializePersistence(localDb, contentVersion)
      .then(() => {
        if (active) setStatus('ready')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause : new Error(String(cause)))
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [provided, localDb, contentVersion])

  return (
    <PersistenceContext.Provider value={{ repositories, status, error }}>
      {children}
    </PersistenceContext.Provider>
  )
}
