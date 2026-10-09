import { useRouteError } from 'react-router'
import { ErrorState } from './ErrorState'

export function RouteErrorPage() {
  const error = useRouteError()
  const description = error instanceof Error ? error.message : undefined

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
      <ErrorState
        description={description}
        onRetry={() => window.location.reload()}
      />
    </div>
  )
}
