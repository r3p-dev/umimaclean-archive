import { useSyncExternalStore } from 'react'

export type NavApp = 'google' | 'waze'

export const NAV_APP_LABEL: Record<NavApp, string> = { google: 'Google Maps', waze: 'Waze' }

const NAV_STORAGE_KEY = 'umima_staff_nav_app'
const NAV_CHANGE_EVENT = 'umima:nav-app-change'

export function getPreferredNavApp(): NavApp {
  if (typeof window === 'undefined') {
    return 'google'
  }
  try {
    return window.localStorage.getItem(NAV_STORAGE_KEY) === 'waze' ? 'waze' : 'google'
  } catch {
    return 'google'
  }
}

export function setPreferredNavApp(choice: NavApp): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(NAV_STORAGE_KEY, choice)
    window.dispatchEvent(new Event(NAV_CHANGE_EVENT))
  } catch {
    // Ignore storage errors.
  }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {}
  }
  window.addEventListener(NAV_CHANGE_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(NAV_CHANGE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

function getServerSnapshot(): NavApp {
  return 'google'
}

export function usePreferredNavApp(): [NavApp, (choice: NavApp) => void] {
  const navApp = useSyncExternalStore(subscribe, getPreferredNavApp, getServerSnapshot)
  return [navApp, setPreferredNavApp]
}
