'use client'

/**
 * CountUp from React Bits: https://reactbits.dev/text-animations/count-up
 * Copyright (c) 2026 David Haz, MIT + Commons Clause (see LICENSE.md in this folder).
 * Changed for Magpie: only its counting mode, whole numbers, and the final number is what screen readers get.
 */

import { animate, cubicBezier, useInView } from 'motion/react'
import { useEffect, useRef } from 'react'

const EASE_OUT = cubicBezier(0.33, 1, 0.68, 1)

type Props = { to: number; duration?: number; className?: string }

/** Counts to a number once it is on screen, and on from where it is when the number changes. */
const CountUp = ({ to, duration = 0.9, className }: Props) => {
  const ref = useRef<HTMLSpanElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  const value = useRef(0)
  const seen = useInView(ref, { once: true })

  useEffect(() => {
    if (!seen) return
    const show = (n: number) => {
      value.current = n
      if (text.current) text.current.textContent = String(Math.round(n))
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return show(to)
    const controls = animate(value.current, to, { duration, ease: EASE_OUT, onUpdate: show })
    return () => controls.stop()
  }, [seen, to, duration])

  return (
    <span ref={ref} className={className}>
      <span ref={text} aria-hidden>
        0
      </span>
      <span className="sr-only">{to}</span>
    </span>
  )
}

export default CountUp
