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

/**
 * Phone layout: up to 760px wide, or up to 480px tall (a phone on its side). On touch the screen's own height
 * counts, not the page's: the keyboard shrinks the page, and a tablet must not turn into a phone while typing.
 * Keep in step with the `phone:` variant in globals.css.
 */
export const usePhone = () =>
  useMedia('(max-width: 760px), ((max-height: 480px) and (pointer: fine)), ((max-device-height: 480px) and (pointer: coarse))')
/** Up to 1180px wide shows at most 3 days. */
export const useNarrowDesktop = () => useMedia('(max-width: 1180px)')
