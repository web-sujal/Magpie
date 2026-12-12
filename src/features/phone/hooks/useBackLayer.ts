'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

const stack: (() => void)[] = []
let ignore = 0
let listening = false
let pendingBack: ReturnType<typeof setTimeout> | null = null

const onPop = () => {
  if (ignore > 0) {
    ignore--
    return
  }
  stack.pop()?.()
}

/**
 * The Android back button closes the top layer first: each open layer adds a
 * history entry, and back pops the newest one instead of leaving the page.
 */
export const useBackLayer = (open: boolean, close: () => void) => {
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  })

  // A layout effect, so the entry is added during the tap's own commit: Chrome's back button skips
  // history entries added after the tap is over.
  useLayoutEffect(() => {
    if (!open) return
    if (!listening) {
      window.addEventListener('popstate', onPop)
      listening = true
    }
    const entry = () => latest.current()
    if (pendingBack) {
      // Closed and reopened in the same tick (React's dev double-mount): keep the entry already in history.
      clearTimeout(pendingBack)
      pendingBack = null
    } else history.pushState({ magpieLayer: stack.length + 1 }, '')
    stack.push(entry)
    return () => {
      const i = stack.indexOf(entry)
      if (i === -1) return // already popped by the back button
      stack.splice(i, 1)
      // Closed some other way (✕, Esc): drop our history entry too, quietly, unless it reopens at once.
      pendingBack = setTimeout(() => {
        pendingBack = null
        ignore++
        history.back()
      })
    }
  }, [open])
}
