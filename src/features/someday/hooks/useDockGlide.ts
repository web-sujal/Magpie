import { useLayoutEffect, useRef } from 'react'
import { glide, offsetOf } from '@/lib/motion'
import type { SomedaySize } from '@/features/shell/store'

/** Full size is another page, so the panel is a new element there: remember where the last one was, briefly. */
const HANDOVER_MS = 300
let last: { top: number; at: number } | null = null

/** Where its top edge belongs, also while it is still gliding there. */
const topOf = (el: HTMLElement) => el.getBoundingClientRect().top - offsetOf(el).y

/** Someday slides between hidden, half and full from wherever its top edge was, including where a drag let go. */
export const useDockGlide = (size: SomedaySize, dragging: boolean) => {
  const ref = useRef<HTMLElement>(null)

  // Follows the top edge through drags and window resizes. Runs after layout, so on a change of size
  // the effect below still sees the old place.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(() => (last = { top: topOf(el), at: Infinity }))
    seen.observe(el)
    return () => {
      seen.disconnect()
      if (last) last.at = performance.now()
    }
  }, [])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || dragging || !last || performance.now() - last.at > HANDOVER_MS) return
    const by = last.top - topOf(el)
    if (Math.abs(by) > 1) glide(el, { y: by })
  }, [size, dragging])

  return ref
}
