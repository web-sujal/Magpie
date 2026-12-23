'use client'

import { useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { ArrowUp } from '@/components/icons'
import { cookie } from '@/features/check-in/shapes'
import { cn } from '@/lib/cn'
import { useStill } from '../hooks/useScrub'
import { glideToTop } from './smooth-scroll'

const BADGE = cookie(9, 7)
/** Degrees per px: a full turn about every two screens. */
const TURN = 0.2

/** Back to the top, once the first screen is gone. The badge rolls along with the page. Without Lenis it is a plain link. */
const ToTop = () => {
  const [shown, setShown] = useState(false)
  const still = useStill()
  const { scrollY } = useScroll()
  const rotate = useTransform(() => (still ? 0 : scrollY.get() * TURN))
  useMotionValueEvent(scrollY, 'change', (y) => setShown(y > window.innerHeight * 0.9))

  return (
    <a
      href="#top"
      aria-label="Back to the top"
      title="Back to the top"
      inert={!shown}
      onClick={(e) => {
        if (!glideToTop()) return
        e.preventDefault()
        // Or Lenis takes the link too, at its own pace.
        e.stopPropagation()
      }}
      className={cn(
        'group fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-30 grid size-15 place-items-center rounded-full text-on-brand transition-[scale,opacity,translate] duration-250 ease-out active:scale-90 active:shadow-none sm:right-6 sm:bottom-6 sm:size-17',
        !shown && 'translate-y-4 scale-60 opacity-0',
        // Next's own button sits in this corner while developing.
        process.env.NODE_ENV === 'development' && 'mb-13',
      )}
    >
      <motion.svg viewBox="0 0 200 200" aria-hidden style={{ rotate }} className="absolute inset-0 fill-brand stroke-bg stroke-[7]">
        <path d={BADGE} />
      </motion.svg>
      <ArrowUp className="relative size-7 transition-transform duration-200 ease-out [@media(hover:hover)]:group-hover:-translate-y-1" />
    </a>
  )
}

export default ToTop
