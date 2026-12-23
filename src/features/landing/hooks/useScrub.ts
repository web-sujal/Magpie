'use client'

import type { RefObject } from 'react'
import { useScroll, useTransform, type UseScrollOptions } from 'motion/react'
import { useMedia } from '@/features/shell/hooks/useMedia'

/** Reduced motion, known only after the first paint, so the page matches what the server sent. */
export const useStill = () => useMedia('(prefers-reduced-motion: reduce)')

/** 0 at the top of the page, 1 once it has scrolled `px`. Always at rest on arrival, however tall the screen is. */
export const useLeaving = (px: number) => {
  const still = useStill()
  const { scrollY } = useScroll()
  return useTransform(() => (still ? 0 : Math.min(1, scrollY.get() / px)))
}

/** How far the scroll has carried `ref` through `offset`, 0 to 1. Under reduced motion it stays at `rest`. */
export const useScrub = (ref: RefObject<HTMLElement | null>, offset: UseScrollOptions['offset'], rest: 0 | 1 = 1) => {
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: ref, offset })
  return useTransform(() => (still ? rest : scrollYProgress.get()))
}
