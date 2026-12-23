'use client'

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

/** Draw every frame while `ref` is on screen, with the seconds gone by. Under reduced motion: once, and when it resizes. */
export const useTravel = (ref: RefObject<Element | null>, draw: (seconds: number, still: boolean) => void) => {
  const latest = useRef(draw)
  useLayoutEffect(() => {
    latest.current = draw
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const loop = (ms: number) => {
      latest.current(ms / 1000, still.matches)
      frame = still.matches ? 0 : requestAnimationFrame(loop)
    }
    const start = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(loop)
    }
    const seen = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : cancelAnimationFrame(frame)))
    const size = new ResizeObserver(() => still.matches && start())
    seen.observe(el)
    size.observe(el)
    still.addEventListener('change', start)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      size.disconnect()
      still.removeEventListener('change', start)
    }
  }, [ref])
}
