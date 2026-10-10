import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/app/layout/AppShell'
import { NotFoundPage } from '@/components/feedback/NotFoundPage'
import { RouteErrorPage } from '@/components/feedback/RouteErrorPage'
import { BreathingPage } from '@/features/breathing/BreathingPage'
import { BreathingSessionPage } from '@/features/breathing/BreathingSessionPage'
import { DataPage } from '@/features/data/DataPage'
import { ExercisesPage } from '@/features/exercises/ExercisesPage'
import { ExerciseDetailPage } from '@/features/exercises/ExerciseDetailPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { PlayerPage } from '@/features/player/PlayerPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { ProgramsPage } from '@/features/programs/ProgramsPage'
import { ProgressPage } from '@/features/progress/ProgressPage'
import { RoutineBuilderPage } from '@/features/routines/RoutineBuilderPage'
import { RoutineDetailPage } from '@/features/routines/RoutineDetailPage'
import { RoutinesPage } from '@/features/routines/RoutinesPage'
import { TodayPage } from '@/features/today/TodayPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'routines', element: <RoutinesPage /> },
      { path: 'programs', element: <ProgramsPage /> },
      { path: 'routines/new', element: <RoutineBuilderPage /> },
      { path: 'routines/:id', element: <RoutineDetailPage /> },
      { path: 'routines/:id/edit', element: <RoutineBuilderPage /> },
      { path: 'exercises', element: <ExercisesPage /> },
      { path: 'exercises/:slug', element: <ExerciseDetailPage /> },
      { path: 'breathe', element: <BreathingPage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'data', element: <DataPage /> },
    ],
  },
  {
    path: '/onboarding',
    element: <OnboardingPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/player',
    element: <PlayerPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/breathe/session',
    element: <BreathingSessionPage />,
    errorElement: <RouteErrorPage />,
  },
  { path: '*', element: <NotFoundPage /> },
]
