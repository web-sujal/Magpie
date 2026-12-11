'use client'

import { useSyncExternalStore } from 'react'

export const useMedia = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )

/** Phone layout: up to 760px wide, or up to 480px tall (a phone on its side). */
export const usePhone = () => useMedia('(max-width: 760px), (max-height: 480px)')
/** Up to 1180px wide shows at most 3 days. */
export const useNarrowDesktop = () => useMedia('(max-width: 1180px)')
