'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { haptic } from '@/lib/feedback'
import { glide, hold, place, sendDown, speedometer } from '@/lib/motion'

/** Dragged this far, or flicked this fast (px per s), the sheet closes. Otherwise it springs back. */
const FAR = 110
const FAST = 500

/** Something under the finger still has room to scroll up, so the finger is scrolling, not dragging the sheet. */
const scrolledDown = (from: EventTarget | null, sheet: HTMLElement) => {
  for (let el = from as HTMLElement | null; el; el = el.parentElement) {
    if (el.scrollTop > 0) return true
    if (el === sheet) return false
  }
  return false
}

/** The page behind is as dark as the sheet is far up. */
const dimming = (sheet: HTMLElement, scrim: HTMLElement | null) => {
  const height = sheet.offsetHeight
  return scrim ? { el: scrim, style: ({ y }: { y: number }) => ({ opacity: String(1 - Math.min(1, y / height)) }) } : undefined
}

/**
 * A bottom sheet that comes from below and leaves the way it came: dragged down, or with `dismiss` (back, a tap
 * outside, ✕), which can run something once it is gone. One value moves it, so a finger can take it at any moment,
 * also while it opens, and it leaves with the finger's speed. Give `ref` to the sheet and `scrim` to what darkens
 * the page behind it, which follows. Pull to refresh is off while a sheet is open (globals.css, data-sheet). Not
 * `enabled` (desktop): it is simply there, and `dismiss` closes at once.
 */
export const useSheet = (enabled: boolean, close: () => void) => {
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  })
  const box = useRef<HTMLElement | null>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const [speed] = useState(speedometer)

  const dismiss = useCallback(
    (after?: () => void, velocity?: number) => {
      if (closing.current) return
      const done = () => {
        latest.current()
        after?.()
      }
      const sheet = box.current
      if (!enabled || !sheet) return done()
      closing.current = true
      // A name being typed is saved when its field is left.
      if (sheet.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
      sendDown(sheet, sheet.offsetHeight, { vy: velocity, along: dimming(sheet, scrim.current), onRest: done })
    },
    [enabled],
  )

  const ref = useCallback(
    (sheet: HTMLElement | null) => {
      box.current = sheet
      if (!sheet || !enabled) return
      closing.current = false
      glide(sheet, { y: sheet.offsetHeight, along: dimming(sheet, scrim.current) })
      let from: { x: number; y: number } | null = null
      let dragging = false
      let far = false
      /** Where the sheet was when the finger took it (not home, when it is caught opening), and how far it is pulled since. */
      let base = 0
      let pulled = 0

      const start = (e: TouchEvent) => {
        // A second finger never takes the sheet over.
        if (dragging) return
        const t = e.touches[0]
        from = !closing.current && e.touches.length === 1 && !scrolledDown(e.target, sheet) ? { x: t.clientX, y: t.clientY } : null
        far = false
      }
      const move = (e: TouchEvent) => {
        if (!from) return
        const t = e.touches[0]
        const moved = t.clientY - from.y
        if (!dragging) {
          const aside = Math.abs(t.clientX - from.x)
          if (moved === 0 && aside === 0) return
          // The first move decides: down drags the sheet, anything else belongs to what is under the finger.
          if (moved <= aside || !e.cancelable) {
            from = null
            return
          }
          dragging = true
          base = hold(sheet).y
          speed.reset()
        }
        e.preventDefault()
        speed.add(e.timeStamp, t.clientY)
        pulled = moved
        // Felt where letting go starts to mean closing, in both directions.
        if (pulled > FAR !== far) {
          far = !far
          haptic('step')
        }
        place(sheet, { y: Math.max(0, base + moved), along: dimming(sheet, scrim.current) })
      }
      const end = (e: TouchEvent) => {
        if (!dragging || !from) return
        from = null
        dragging = false
        const vy = speed.read(e.timeStamp)
        if (e.type === 'touchend' && (pulled > FAR || vy > FAST)) return dismiss(undefined, vy)
        glide(sheet, { vy, along: dimming(sheet, scrim.current) })
      }

      sheet.addEventListener('touchstart', start, { passive: true })
      // Not passive: it must be able to stop the browser from scrolling or refreshing instead.
      sheet.addEventListener('touchmove', move, { passive: false })
      sheet.addEventListener('touchend', end)
      sheet.addEventListener('touchcancel', end)
      return () => {
        box.current = null
        sheet.removeEventListener('touchstart', start)
        sheet.removeEventListener('touchmove', move)
        sheet.removeEventListener('touchend', end)
        sheet.removeEventListener('touchcancel', end)
      }
    },
    [enabled, dismiss, speed],
  )

  return { ref, scrim, dismiss }
}
