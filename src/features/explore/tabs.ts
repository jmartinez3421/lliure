export const EXPLORE_TABS = ['routines', 'programs', 'exercises'] as const

export type ExploreTab = (typeof EXPLORE_TABS)[number]

/** Pestaña pedida en `?tab=`; un valor ausente o desconocido es «rutinas». */
export function parseExploreTab(value: string | null): ExploreTab {
  return EXPLORE_TABS.find((tab) => tab === value) ?? 'routines'
}
