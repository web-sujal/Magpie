'use client'

import { useEffect, type RefObject } from 'react'

/**
 * A sideways move is ours from its first step (`from` is where the finger went down): the browser must not start a
 * scroll of its own with it, because a fling it thinks is still going eats the next tap. Needs a listener of its
 * own; React's cannot prevent anything.
 */
export const useOwnSwipe = (
  box: RefObject<HTMLElement | null>,
  from: RefObject<{ x: number; y: number } | null>,
  swipe: RefObject<unknown>,
) => {
  useEffect(() => {
    const el = box.current
    if (!el) return
    const onMove = (e: TouchEvent) => {
      if (!from.current || !e.cancelable) return
      const { clientX: x, clientY: y } = e.touches[0]
      if (swipe.current || isSideways(x - from.current.x, y - from.current.y)) e.preventDefault()
    }
    el.addEventListener('touchmove', onMove, { passive: false })
    return () => el.removeEventListener('touchmove', onMove)
  }, [box, from, swipe])
}

/** More across than down: turning a page, not scrolling it. */
export const isSideways = (dx: number, dy: number) => Math.abs(dx) >= Math.abs(dy) * 1.2
