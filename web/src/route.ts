import { useSyncExternalStore } from 'react'

export const PAGES = [
  { path: '#/', label: 'Check price' },
  { path: '#/history', label: 'History' },
  { path: '#/budget', label: 'Budget' },
  { path: '#/receipts', label: 'Receipts' },
] as const

export type Path = (typeof PAGES)[number]['path']

// Hash routes need no server setup and leave the ?demo query in place.
function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoute(): Path {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return PAGES.find((page) => page.path === hash)?.path ?? '#/'
}
