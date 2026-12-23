'use client'

import { useCallback, useEffect, useRef } from 'react'
import { haptic } from '@/lib/feedback'

/** Dragged this far, or flicked this fast (px per ms), the sheet closes. Otherwise it springs back. */
const FAR = 110
const FAST = 0.5
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'
const DURATION = 180

/** Something under the finger still has room to scroll up, so the finger is scrolling, not dragging the sheet. */
const scrolledDown = (from: EventTarget | null, sheet: HTMLElement) => {
  for (let el = from as HTMLElement | null; el; el = el.parentElement) {
    if (el.scrollTop > 0) return true
    if (el === sheet) return false
  }
  return false
}

/**
 * A bottom sheet that leaves the way it came: dragged down, or with `dismiss` (back, a tap outside, ✕), which can
 * run something once it is gone. Give `ref` to the sheet; its parent is its backdrop. Pull to refresh is off while
 * a sheet is open (globals.css, data-sheet). Not `enabled` (desktop): `dismiss` closes at once.
 */
export const useSheet = (enabled: boolean, close: () => void) => {
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  })
  const box = useRef<HTMLElement | null>(null)
  const closing = useRef(false)

  const dismiss = useCallback(
    (after?: () => void) => {
      if (closing.current) return
      const done = () => {
        latest.current()
        after?.()
      }
      const sheet = box.current
      if (!enabled || !sheet || typeof sheet.animate !== 'function') return done()
      closing.current = true
      // A name being typed is saved when its field is left.
      if (sheet.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
      const from = sheet.style.transform || 'none'
      sheet.getAnimations().forEach((a) => a.cancel())
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const options: KeyframeAnimationOptions = { duration: still ? 0 : DURATION, easing: EASE, fill: 'forwards' }
      sheet.parentElement?.animate([{ opacity: 1 }, { opacity: 0 }], options)
      sheet.animate([{ transform: from }, { transform: 'translateY(100%)' }], options).onfinish = done
    },
    [enabled],
  )

  const ref = useCallback(
    (sheet: HTMLElement | null) => {
      box.current = sheet
      if (!sheet || !enabled) return
      closing.current = false
      let from: { x: number; y: number } | null = null
      let dragging = false
      let far = false
      let last = { y: 0, at: 0 }
      let speed = 0

      const start = (e: TouchEvent) => {
        // A second finger never takes the sheet over.
        if (dragging) return
        const t = e.touches[0]
        from = !closing.current && e.touches.length === 1 && !scrolledDown(e.target, sheet) ? { x: t.clientX, y: t.clientY } : null
        last = { y: t.clientY, at: e.timeStamp }
        speed = 0
        far = false
      }
      const move = (e: TouchEvent) => {
        if (!from) return
        const t = e.touches[0]
        const down = t.clientY - from.y
        if (!dragging) {
          const aside = Math.abs(t.clientX - from.x)
          if (down === 0 && aside === 0) return
          // The first move decides: down drags the sheet, anything else belongs to what is under the finger.
          if (down <= aside || !e.cancelable) {
            from = null
            return
          }
          dragging = true
          sheet.getAnimations().forEach((a) => a.cancel())
        }
        e.preventDefault()
        speed = (t.clientY - last.y) / Math.max(1, e.timeStamp - last.at)
        last = { y: t.clientY, at: e.timeStamp }
        // Felt where letting go starts to mean closing, in both directions.
        if (down > FAR !== far) {
          far = !far
          haptic('step')
        }
        sheet.style.transform = `translateY(${Math.max(0, down)}px)`
      }
      const end = (e: TouchEvent) => {
        if (!dragging || !from) return
        const down = Math.max(0, last.y - from.y)
        // A finger that rested before letting go is not a flick.
        const flicked = e.timeStamp - last.at < 80 && speed > FAST
        from = null
        dragging = false
        if (e.type === 'touchend' && (down > FAR || flicked)) return dismiss()
        const at = sheet.style.transform
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches
        sheet.style.transform = ''
        sheet.animate([{ transform: at }, { transform: 'none' }], { duration: still ? 0 : DURATION, easing: EASE })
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
    [enabled, dismiss],
  )

  return { ref, dismiss }
}
