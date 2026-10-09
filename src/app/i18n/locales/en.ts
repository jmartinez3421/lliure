export const en = {
  app: {
    name: 'Lliure',
    tagline: 'Mobility and stretching for CrossFit, kickboxing and MMA',
    disclaimer:
      'Educational app, not a diagnostic tool. Stop and seek professional assessment if you have acute pain.',
  },
  nav: {
    primary: 'Main navigation',
    today: 'Today',
    routines: 'Routines',
    exercises: 'Exercises',
    progress: 'Progress',
    profile: 'Profile',
  },
  actions: {
    close: 'Close',
    retry: 'Retry',
  },
  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
  },
  language: {
    label: 'Language',
    es: 'Español',
    ca: 'Català',
    en: 'English',
  },
  common: {
    loading: 'Loading…',
    error: 'Something went wrong',
    comingSoon: 'Coming soon',
  },
  onboarding: {
    title: 'Initial setup',
    start: 'Start',
  },
  pages: {
    today: {
      title: 'Today',
      subtitle: 'Check-in, recommendation and plan.',
    },
    routines: {
      title: 'Routines',
      subtitle: 'Collections, filters and your own routines.',
    },
    exercises: {
      title: 'Exercises',
      subtitle: 'Local library with search and filters.',
    },
    progress: {
      title: 'Progress',
      subtitle: 'Adherence, volume, assessments and trends.',
    },
    profile: {
      title: 'Profile',
      subtitle: 'Sports, plan, equipment, reminders and data.',
    },
    player: {
      title: 'Session',
      exit: 'Exit session',
    },
    notFound: {
      title: 'Page not found',
      subtitle: 'The route you were looking for does not exist.',
    },
  },
  bootstrap: {
    heading: 'Base ready',
    body: 'The shell, theme, routing and translations are wired. Next: domain and content.',
  },
}

export type Translations = typeof en
