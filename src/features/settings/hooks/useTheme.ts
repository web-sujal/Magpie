'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { applyTheme, THEME_KEY, type Theme } from '@/lib/theme'

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener('change', onChange)
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    media.removeEventListener('change', onChange)
    window.removeEventListener('storage', onChange)
  }
}

const readChoice = (): Theme => {
  const saved = localStorage.getItem(THEME_KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

/** The picked theme ("system" until the user picks) and what is showing now. */
export const useTheme = () => {
  const choice = useSyncExternalStore(subscribe, readChoice, () => 'system' as Theme)
  const systemDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false,
  )
  const resolved: 'light' | 'dark' = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice
  const setTheme = useCallback((theme: Theme) => {
    applyTheme(theme)
    emit()
  }, [])
  return { choice, resolved, setTheme }
}
