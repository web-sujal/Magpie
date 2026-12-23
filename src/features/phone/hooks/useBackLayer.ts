'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

const stack: (() => void)[] = []
let listening = false
/** Layers closed without the back button, whose history entries are still to be dropped. */
let owed = 0
let timer: ReturnType<typeof setTimeout> | undefined
/** We are going back ourselves: the next popstate is ours, not the user's. */
let leaving = false
let waiting: (() => void)[] = []

const depth = () => (history.state as { magpieLayer?: number } | null)?.magpieLayer ?? 0

const settle = () => {
  if (owed > 0 || leaving) return
  const ready = waiting
  waiting = []
  ready.forEach((go) => go())
}

/** Drop every owed entry in one step: two quick history.back() calls can count as one. */
const drop = () => {
  if (leaving) return
  // Another page was opened on top meanwhile: going back now would leave it.
  if (owed > 0 && depth() > 0) {
    leaving = true
    history.go(-Math.min(owed, depth()))
  }
  owed = 0
  settle()
}

const push = () => history.pushState({ magpieLayer: stack.length + 1 }, '')

const onPop = () => {
  if (!leaving) return void stack.pop()?.()
  leaving = false
  // A layer opened while we were on the way back lost its entry: give it one again.
  if (depth() < stack.length) history.pushState({ magpieLayer: stack.length }, '')
  drop()
}

/** Run `go` once closed layers have left the history, so opening a page does not race with going back. */
export const afterLayers = (go: () => void) => {
  waiting.push(go)
  // After this commit's own layers have closed.
  setTimeout(settle)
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
    // One layer closed and another opened in the same tick (or React's dev double-mount): it takes over the entry.
    if (owed > 0) owed--
    else push()
    stack.push(entry)
    return () => {
      const i = stack.indexOf(entry)
      if (i === -1) return // already popped by the back button
      stack.splice(i, 1)
      // Closed some other way (✕, Esc): drop our history entry too, quietly.
      owed++
      clearTimeout(timer)
      timer = setTimeout(drop)
    }
  }, [open])
}
