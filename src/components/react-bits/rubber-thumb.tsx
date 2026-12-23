'use client'

/*
 * The thumb of RubberSegment from React Bits (https://reactbits.dev/micro/rubber-segment).
 * Copyright (c) 2026 David Haz, MIT + Commons Clause (LICENSE.md in this folder): fine inside an app, not to be
 * sold or shared on its own.
 *
 * Kept: how it travels. It stretches over where it was and where it goes, then its back edge catches up and squashes
 * a little before it settles.
 * Changed: only the thumb, behind items that are drawn by someone else and may change width; no dragging of its own.
 */
import { useEffect, useLayoutEffect, useRef } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { cn } from '@/lib/cn'

/** Left and right edge, in px from the left of the box it moves in. */
export type Slot = { l: number; r: number }

const STRETCH = { duration: 0.19, ease: [0.23, 1, 0.32, 1] } as const
/** The landing starts while it still stretches (ms), so the two read as one move. */
const HANDOFF = 105
const LAND = { type: 'spring', duration: 0.3, bounce: 0 } as const
const RELAX = { type: 'spring', duration: 0.16, bounce: 0 } as const
const SQUASH = 3

type Props = {
  /** Where it is, or null to hide it. */
  slot: Slot | null
  /** Which item that is. A new one is travelled to; the same one in another place is not. */
  index: number
  className?: string
}

/** Fills the box it is in and shows only the part between its edges, so moving it never touches the layout. */
const RubberThumb = ({ slot, index, className }: Props) => {
  const still = useReducedMotion()
  const left = useMotionValue(0)
  const right = useMotionValue(0)
  const clipPath = useTransform(() => `inset(0 calc(100% - ${right.get()}px) 0 ${left.get()}px round 999px)`)
  const last = useRef<{ index: number; slot: Slot } | null>(null)
  const landing = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** Counts the trips, so one that was overtaken does not finish. */
  const trip = useRef(0)
  const [l, r] = [slot?.l, slot?.r]

  useLayoutEffect(() => {
    const from = last.current
    const to = l === undefined || r === undefined ? null : { l, r }
    last.current = to && { index, slot: to }
    clearTimeout(landing.current)
    const mine = ++trip.current
    if (!to) return
    if (!from || from.index === index || still) {
      left.jump(to.l)
      right.jump(to.r)
      return
    }
    // The further it goes, the less of the way it covers at once.
    const reach = 1 / Math.sqrt(Math.abs(index - from.index))
    animate(left, to.l + (Math.min(from.slot.l, to.l) - to.l) * reach, STRETCH)
    animate(right, to.r + (Math.max(from.slot.r, to.r) - to.r) * reach, STRETCH)
    landing.current = setTimeout(() => {
      const way = Math.sign(index - from.index)
      const [front, frontTo, back, backTo] = way > 0 ? [right, to.r, left, to.l] : [left, to.l, right, to.r]
      animate(front, frontTo, { ...LAND, velocity: front.getVelocity() })
      void animate(back, backTo + way * SQUASH, { ...LAND, velocity: back.getVelocity() }).then(() => {
        if (trip.current === mine) animate(back, backTo, RELAX)
      })
    }, HANDOFF)
  }, [index, l, r, still, left, right])

  useEffect(
    () => () => {
      clearTimeout(landing.current)
      left.stop()
      right.stop()
    },
    [left, right],
  )

  return <motion.span aria-hidden className={cn('pointer-events-none absolute', !slot && 'hidden', className)} style={{ clipPath }} />
}

export default RubberThumb
