'use client'

import { useSyncExternalStore } from 'react'

/** Chrome and Edge only; not in TypeScript's own types. */
type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }

let waiting: InstallEvent | null = null
const listeners = new Set<() => void>()
const save = (event: InstallEvent | null) => {
  waiting = event
  listeners.forEach((tell) => tell())
}

// The browser says it once, maybe before anything here is on screen.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    save(event as InstallEvent)
  })
  window.addEventListener('appinstalled', () => save(null))
}

const subscribe = (tell: () => void) => {
  listeners.add(tell)
  return () => void listeners.delete(tell)
}

/** Opens the browser's own install question. Null where the browser has none, like Safari and Firefox. */
export const useInstall = () => {
  const event = useSyncExternalStore(
    subscribe,
    () => waiting,
    () => null,
  )
  if (!event) return null
  return async () => {
    // Each one can be used only once.
    await event.prompt()
    save(null)
  }
}
