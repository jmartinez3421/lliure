import {
  Suspense,
  createElement,
  lazy,
  type ComponentType,
  type ReactNode,
} from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/app/layout/AppShell'
import { NotFoundPage } from '@/components/feedback/NotFoundPage'
import { RouteErrorPage } from '@/components/feedback/RouteErrorPage'
import { PageSkeleton } from '@/components/ui/Skeleton'

/**
 * Cada pantalla se carga de forma diferida (code-splitting por ruta): reduce el
 * bundle inicial y el aviso de chunk grande. Mientras carga, un esqueleto
 * accesible resuelve el fallback.
 */
function page(loader: () => Promise<{ default: ComponentType }>): ReactNode {
  const lazyComponent = lazy(loader)
  return createElement(
    Suspense,
    { fallback: createElement(PageSkeleton) },
    createElement(lazyComponent),
  )
}

const loadToday = () =>
  import('@/features/today/TodayPage').then((m) => ({ default: m.TodayPage }))
const loadRoutineBuilder = () =>
  import('@/features/routines/RoutineBuilderPage').then((m) => ({
    default: m.RoutineBuilderPage,
  }))
const loadRoutineDetail = () =>
  import('@/features/routines/RoutineDetailPage').then((m) => ({
    default: m.RoutineDetailPage,
  }))
const loadExerciseDetail = () =>
  import('@/features/exercises/ExerciseDetailPage').then((m) => ({
    default: m.ExerciseDetailPage,
  }))
const loadCustomExerciseEditor = () =>
  import('@/features/exercises/CustomExerciseForm').then((m) => ({
    default: m.CustomExerciseEditorPage,
  }))
const loadCalm = () =>
  import('@/features/wellness/CalmPage').then((m) => ({
    default: m.CalmPage,
  }))
const loadWellnessPlay = () =>
  import('@/features/wellness/WellnessPlayPage').then((m) => ({
    default: m.WellnessPlayPage,
  }))
const loadProgress = () =>
  import('@/features/progress/ProgressPage').then((m) => ({
    default: m.ProgressPage,
  }))
const loadSettings = () =>
  import('@/features/profile/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  }))
const loadExplore = () =>
  import('@/features/explore/ExplorePage').then((m) => ({
    default: m.ExplorePage,
  }))
const loadDen = () =>
  import('@/features/den/DenPage').then((m) => ({ default: m.DenPage }))
const loadData = () =>
  import('@/features/data/DataPage').then((m) => ({ default: m.DataPage }))
const loadOnboarding = () =>
  import('@/features/onboarding/OnboardingPage').then((m) => ({
    default: m.OnboardingPage,
  }))
const loadProfileEditor = () =>
  import('@/features/profile/ProfileEditorPage').then((m) => ({
    default: m.ProfileEditorPage,
  }))
const loadPlayer = () =>
  import('@/features/player/PlayerPage').then((m) => ({
    default: m.PlayerPage,
  }))

/** Herramientas internas: el bundle de producción no las incluye. */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/floki-lab',
        element: page(() =>
          import('@/features/dev/FlokiLabPage').then((m) => ({
            default: m.FlokiLabPage,
          })),
        ),
        errorElement: <RouteErrorPage />,
      },
      {
        path: '/dev/floki-3d',
        element: page(() =>
          import('@/features/dev/Floki3dReviewPage').then((m) => ({
            default: m.Floki3dReviewPage,
          })),
        ),
        errorElement: <RouteErrorPage />,
      },
    ]
  : []

/** Rutas de la 1.x que siguen funcionando como redirección. */
const legacyRedirects: RouteObject[] = [
  ['today', '/'],
  ['breathe', '/wellness'],
  ['breathe/session', '/wellness'],
  ['profile', '/settings'],
  ['routines', '/explore'],
  ['programs', '/explore?tab=programs'],
  ['exercises', '/explore?tab=exercises'],
].map(([path, to]) => ({ path, element: <Navigate to={to!} replace /> }))

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: page(loadToday) },
      { path: 'wellness', element: page(loadCalm) },
      { path: 'explore', element: page(loadExplore) },
      { path: 'den', element: page(loadDen) },
      { path: 'settings', element: page(loadSettings) },
      { path: 'routines/new', element: page(loadRoutineBuilder) },
      { path: 'routines/:id', element: page(loadRoutineDetail) },
      { path: 'routines/:id/edit', element: page(loadRoutineBuilder) },
      { path: 'exercises/new', element: page(loadCustomExerciseEditor) },
      {
        path: 'exercises/:slug/edit',
        element: page(loadCustomExerciseEditor),
      },
      { path: 'exercises/:slug', element: page(loadExerciseDetail) },
      { path: 'progress', element: page(loadProgress) },
      { path: 'data', element: page(loadData) },
      ...legacyRedirects,
    ],
  },
  {
    path: '/onboarding',
    element: page(loadOnboarding),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/settings/profile',
    element: page(loadProfileEditor),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/player',
    element: page(loadPlayer),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/wellness/play/:slug',
    element: page(loadWellnessPlay),
    errorElement: <RouteErrorPage />,
  },
  ...devRoutes,
  { path: '*', element: <NotFoundPage /> },
]
