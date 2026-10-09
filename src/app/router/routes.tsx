import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/app/layout/AppShell'
import { NotFoundPage } from '@/components/feedback/NotFoundPage'
import { RouteErrorPage } from '@/components/feedback/RouteErrorPage'
import { ExercisesPage } from '@/features/exercises/ExercisesPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { PlayerPage } from '@/features/player/PlayerPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { ProgressPage } from '@/features/progress/ProgressPage'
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
      { path: 'exercises', element: <ExercisesPage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: 'profile', element: <ProfilePage /> },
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
  { path: '*', element: <NotFoundPage /> },
]
