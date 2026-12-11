'use client'

import { useEffect, useRef } from 'react'

const stack: (() => void)[] = []
let ignore = 0
let listening = false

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

  useEffect(() => {
    if (!open) return
    if (!listening) {
      window.addEventListener('popstate', onPop)
      listening = true
    }
    const entry = () => latest.current()
    // Pushed on the next tick, so a mount that is undone at once (React dev double-mount) leaves history alone.
    const timer = setTimeout(() => {
      stack.push(entry)
      history.pushState({ magpieLayer: stack.length }, '')
    })
    return () => {
      clearTimeout(timer)
      const i = stack.indexOf(entry)
      // Closed some other way (✕, Esc): drop our history entry too, quietly.
      if (i !== -1) {
        stack.splice(i, 1)
        ignore++
        history.back()
      }
    }
  }, [open])
}
