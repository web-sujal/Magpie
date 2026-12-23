'use client'

import { useRef } from 'react'
import { motion, useTransform } from 'motion/react'
import Logo from '@/components/shared/logo'
import { cn } from '@/lib/cn'
import { useLeaving, useScrub } from '../hooks/useScrub'

/** px of scroll until it has left. */
const GONE_AFTER = 760
const ARRIVE = { type: 'spring', visualDuration: 1.1, bounce: 0.22, delay: 0.15 } as const

/** White with its berry, as on the app icon. Flies in when the page opens, and off over the top as you scroll on. */
export const LeavingBird = ({ className }: { className: string }) => {
  const p = useLeaving(GONE_AFTER)
  const x = useTransform(p, [0, 1], ['0vw', '34vw'])
  const y = useTransform(p, [0, 0.3, 1], ['0vh', '-4vh', '-40vh'])
  const rotate = useTransform(p, [0, 1], [0, -20])
  return (
    <div aria-hidden className={cn('pointer-events-none', className)}>
      <motion.div style={{ x, y, rotate }}>
        <motion.div
          initial={{ x: '-46vw', y: 150, rotate: 24, scale: 0.6 }}
          animate={{ x: 0, y: 0, rotate: 0, scale: 1 }}
          transition={ARRIVE}
        >
          <Logo className="w-full [&_circle]:fill-current" />
        </motion.div>
      </motion.div>
    </div>
  )
}

/** The same bird comes back at the end of the page. */
export const ReturningBird = ({ className }: { className: string }) => {
  const spot = useRef<HTMLDivElement>(null)
  const p = useScrub(spot, ['start end', 'end end'])
  const x = useTransform(p, [0, 1], ['-70vw', '0vw'])
  const y = useTransform(p, [0, 0.6, 1], ['-46vh', '-40vh', '0vh'])
  const rotate = useTransform(p, [0, 0.7, 1], [26, -8, 0])
  const scale = useTransform(p, [0, 1], [0.35, 1])
  // Not while it would cross the words of the section before.
  const opacity = useTransform(p, [0.4, 0.55], [0, 1])
  return (
    <div ref={spot} aria-hidden className={cn('pointer-events-none', className)}>
      <motion.div style={{ x, y, rotate, scale, opacity }}>
        <Logo className="w-full [&_circle]:fill-current" />
      </motion.div>
    </div>
  )
}
