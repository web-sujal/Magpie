'use client'

import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { haptic } from '@/lib/feedback'

/** The first item takes a clear move, so a tap that slips is still a tap. Each further one takes a step. */
const FIRST = 24
const STEP = 44

/** How many items a finger that moved `dx` is away from where it started. */
export const stepsFor = (dx: number) => (Math.abs(dx) < FIRST ? 0 : Math.sign(dx) * (1 + Math.floor((Math.abs(dx) - FIRST) / STEP)))

type Swipe = { pointer: number; x: number; from: number; at: number }

/**
 * Swipe along the dock to change page, from wherever the thumb is: what counts is how far it moves, not what is under
 * it, so the far items need no reaching. The highlight moves along, each item can be felt, and letting go opens it.
 */
export const useDockSwipe = (count: number, active: number, onPick: (index: number) => void) => {
  const swipe = useRef<Swipe | null>(null)
  /** The click that ends a swipe is not a tap on what happens to be there. */
  const swiped = useRef(false)
  const [preview, setPreview] = useState<number | null>(null)

  const end = (e: PointerEvent, pick: boolean) => {
    const s = swipe.current
    if (s?.pointer !== e.pointerId) return
    swipe.current = null
    setPreview(null)
    if (pick && s.at !== s.from) onPick(s.at)
  }

  return {
    preview,
    bind: {
      onPointerDown: (e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0) return
        swiped.current = false
        swipe.current = { pointer: e.pointerId, x: e.clientX, from: active, at: active }
      },
      onPointerMove: (e: PointerEvent) => {
        const s = swipe.current
        if (s?.pointer !== e.pointerId || active < 0) return
        const steps = stepsFor(e.clientX - s.x)
        if (steps) swiped.current = true
        const at = Math.max(0, Math.min(count - 1, s.from + steps))
        if (at === s.at) return
        s.at = at
        setPreview(at)
        haptic('step')
      },
      onPointerUp: (e: PointerEvent) => end(e, true),
      onPointerCancel: (e: PointerEvent) => end(e, false),
      onClickCapture: (e: MouseEvent) => {
        if (!swiped.current) return
        swiped.current = false
        e.preventDefault()
        e.stopPropagation()
      },
    },
  }
}
