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
const loadRoutines = () =>
  import('@/features/routines/RoutinesPage').then((m) => ({
    default: m.RoutinesPage,
  }))
const loadRoutineBuilder = () =>
  import('@/features/routines/RoutineBuilderPage').then((m) => ({
    default: m.RoutineBuilderPage,
  }))
const loadRoutineDetail = () =>
  import('@/features/routines/RoutineDetailPage').then((m) => ({
    default: m.RoutineDetailPage,
  }))
const loadExercises = () =>
  import('@/features/exercises/ExercisesPage').then((m) => ({
    default: m.ExercisesPage,
  }))
const loadExerciseDetail = () =>
  import('@/features/exercises/ExerciseDetailPage').then((m) => ({
    default: m.ExerciseDetailPage,
  }))
const loadCustomExerciseEditor = () =>
  import('@/features/exercises/CustomExerciseForm').then((m) => ({
    default: m.CustomExerciseEditorPage,
  }))
const loadBreathing = () =>
  import('@/features/breathing/BreathingPage').then((m) => ({
    default: m.BreathingPage,
  }))
const loadBreathingSession = () =>
  import('@/features/breathing/BreathingSessionPage').then((m) => ({
    default: m.BreathingSessionPage,
  }))
const loadProgress = () =>
  import('@/features/progress/ProgressPage').then((m) => ({
    default: m.ProgressPage,
  }))
const loadProfile = () =>
  import('@/features/profile/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
const loadPrograms = () =>
  import('@/features/programs/ProgramsPage').then((m) => ({
    default: m.ProgramsPage,
  }))
const loadData = () =>
  import('@/features/data/DataPage').then((m) => ({ default: m.DataPage }))
const loadOnboarding = () =>
  import('@/features/onboarding/OnboardingPage').then((m) => ({
    default: m.OnboardingPage,
  }))
const loadPlayer = () =>
  import('@/features/player/PlayerPage').then((m) => ({
    default: m.PlayerPage,
  }))

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: page(loadToday) },
      { path: 'routines', element: page(loadRoutines) },
      { path: 'programs', element: page(loadPrograms) },
      { path: 'routines/new', element: page(loadRoutineBuilder) },
      { path: 'routines/:id', element: page(loadRoutineDetail) },
      { path: 'routines/:id/edit', element: page(loadRoutineBuilder) },
      { path: 'exercises', element: page(loadExercises) },
      { path: 'exercises/new', element: page(loadCustomExerciseEditor) },
      {
        path: 'exercises/:slug/edit',
        element: page(loadCustomExerciseEditor),
      },
      { path: 'exercises/:slug', element: page(loadExerciseDetail) },
      { path: 'breathe', element: page(loadBreathing) },
      { path: 'progress', element: page(loadProgress) },
      { path: 'profile', element: page(loadProfile) },
      { path: 'data', element: page(loadData) },
    ],
  },
  {
    path: '/onboarding',
    element: page(loadOnboarding),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/player',
    element: page(loadPlayer),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/breathe/session',
    element: page(loadBreathingSession),
    errorElement: <RouteErrorPage />,
  },
  { path: '*', element: <NotFoundPage /> },
]
