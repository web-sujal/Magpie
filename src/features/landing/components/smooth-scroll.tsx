'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

let page: Lenis | null = null

/** Slow to leave and slow to arrive. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)

/** An unhurried ride to the top: longer from further down, 1.4 to 3.2 seconds. A scroll of your own stops it. False without Lenis. */
export const glideToTop = () => {
  if (!page) return false
  page.scrollTo(0, { duration: Math.min(3.2, Math.max(1.4, window.scrollY / 3500)), easing: easeInOut })
  return true
}

/** Lenis for the wheel, on this page only. Touch keeps the phone's own scrolling, and reduced motion keeps the browser's. */
const SmoothScroll = () => {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 })
    page = lenis
    return () => {
      page = null
      lenis.destroy()
    }
  }, [])
  return null
}

export default SmoothScroll
