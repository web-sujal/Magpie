'use client'

import { useCallback, useEffect, useRef } from 'react'

/** Dragged this far, or flicked this fast (px per ms), the sheet closes. Otherwise it springs back. */
const FAR = 110
const FAST = 0.5
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** Something under the finger still has room to scroll up, so the finger is scrolling, not dragging the sheet. */
const scrolledDown = (from: EventTarget | null, sheet: HTMLElement) => {
  for (let el = from as HTMLElement | null; el; el = el.parentElement) {
    if (el.scrollTop > 0) return true
    if (el === sheet) return false
  }
  return false
}

/**
 * Drag a bottom sheet down to close it. Give the result to the sheet as its ref. The sheet's parent is
 * its backdrop. Pull to refresh is off while a sheet is open (globals.css, data-sheet).
 */
export const useSheetDrag = (enabled: boolean, close: () => void) => {
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  })

  return useCallback(
    (sheet: HTMLElement | null) => {
      if (!sheet || !enabled) return
      let from: { x: number; y: number } | null = null
      let dragging = false
      let closing = false
      let last = { y: 0, at: 0 }
      let speed = 0

      const start = (e: TouchEvent) => {
        const t = e.touches[0]
        from = !closing && e.touches.length === 1 && !scrolledDown(e.target, sheet) ? { x: t.clientX, y: t.clientY } : null
        last = { y: t.clientY, at: e.timeStamp }
        speed = 0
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
        sheet.style.transform = `translateY(${Math.max(0, down)}px)`
      }
      const end = (e: TouchEvent) => {
        if (!dragging || !from) return
        const down = Math.max(0, last.y - from.y)
        // A finger that rested before letting go is not a flick.
        const flicked = e.timeStamp - last.at < 80 && speed > FAST
        from = null
        dragging = false
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches
        const leave = e.type === 'touchend' && (down > FAR || flicked)
        const at = sheet.style.transform
        const options = { duration: still ? 0 : 180, easing: EASE }
        if (!leave) {
          sheet.style.transform = ''
          sheet.animate([{ transform: at }, { transform: 'none' }], options)
          return
        }
        closing = true
        // A name being typed is saved when its field is left.
        if (sheet.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
        sheet.parentElement?.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, fill: 'forwards' })
        sheet.animate([{ transform: at }, { transform: 'translateY(100%)' }], { ...options, fill: 'forwards' }).onfinish = () =>
          latest.current()
      }

      sheet.addEventListener('touchstart', start, { passive: true })
      // Not passive: it must be able to stop the browser from scrolling or refreshing instead.
      sheet.addEventListener('touchmove', move, { passive: false })
      sheet.addEventListener('touchend', end)
      sheet.addEventListener('touchcancel', end)
      return () => {
        sheet.removeEventListener('touchstart', start)
        sheet.removeEventListener('touchmove', move)
        sheet.removeEventListener('touchend', end)
        sheet.removeEventListener('touchcancel', end)
      }
    },
    [enabled],
  )
}
