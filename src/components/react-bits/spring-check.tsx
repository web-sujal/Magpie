'use client'

/*
 * SpringCheck from React Bits (https://reactbits.dev/micro/spring-check).
 * Copyright (c) 2026 David Haz, MIT + Commons Clause (LICENSE.md in this folder): fine inside an app, not to be
 * sold or shared on its own. The tick path is Tick02 from Hugeicons free (https://hugeicons.com, MIT).
 *
 * Kept: the one spring that fills the box, draws the tick, dims the words and runs the line, with its timing.
 * Changed: split in three (box, words, line) that share the spring, so the words can hold links and fields; always
 * controlled; the line covers every line of the text; the box also turns from a rounded square into a circle; it
 * moves for the keyboard too, since a tick here often comes from a shortcut or a toolbar; Magpie's colours.
 */
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion, type MotionValue } from 'motion/react'
import { cn } from '@/lib/cn'

const VISUAL_DURATION = 0.24
const RULE_END = 0.84
const SWELL = 0.35
const STRIKE_LAG = 0.12
const BOUNCE = 0.2
const TICK_PATH = 'M5 14L8.5 17.5L19 6.5'

/** Box, open corner and done corner (half the box: a circle), in px. */
const SIZES = { sm: ['size-5', 7, 10], md: ['size-6', 8, 12], lg: ['size-7', 9, 14] } as const

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const zetaOf = (bounce: number) => (bounce <= 0 ? 1 : -Math.log(bounce) / Math.sqrt(Math.PI ** 2 + Math.log(bounce) ** 2))

/** 0 when open, 1 when done. Everything about a tick is drawn from this one value; a change of mind carries its speed over. */
export const useSpringCheck = (checked: boolean) => {
  const t = useMotionValue(checked ? 1 : 0)
  const reduce = useReducedMotion()

  // Before paint, so it starts in the same frame as the row's glide.
  useLayoutEffect(() => {
    const target = checked ? 1 : 0
    if (reduce) return t.jump(target)
    if (t.get() === target && t.getVelocity() === 0) return
    const controls = animate(t, target, { type: 'spring', visualDuration: VISUAL_DURATION, bounce: 1 - zetaOf(BOUNCE) })
    return () => controls.stop()
  }, [checked, reduce, t])

  return t
}

/** Draws now and on every step of the spring. */
const useDrawn = (t: MotionValue<number>, draw: (value: number) => void) => {
  useMotionValueEvent(t, 'change', draw)
  useLayoutEffect(() => draw(t.get()))
}

type Props = {
  t: MotionValue<number>
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  size?: keyof typeof SIZES
  /** On a highlighted row: the outline takes the row's text colour. */
  tinted?: boolean
}

const SpringCheck = ({ t, checked, onChange, label, size = 'md', tinted }: Props) => {
  const box = useRef<HTMLSpanElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const tick = useRef<SVGPathElement>(null)
  const [boxSize, open, done] = SIZES[size]

  useDrawn(t, (value) => {
    const held = clamp01(value)
    if (box.current) {
      box.current.style.transform = `scale(${1 + SWELL * Math.max(0, value - 1)})`
      box.current.style.borderRadius = `${open + (done - open) * held}px`
    }
    if (fill.current) fill.current.style.transform = `scale(${Math.max(value, 0)})`
    if (tick.current) tick.current.style.strokeDashoffset = String(1 - clamp01((held - 0.26) / 0.74))
  })

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={cn(
        'group/check relative block shrink-0 touch-manipulation rounded-[10px] active:shadow-none',
        // A bigger touch target than the box itself.
        'before:absolute before:-inset-2.5 before:content-[""] [@media(hover:none)]:before:-inset-3',
        boxSize,
      )}
    >
      <span className="block size-full transition-transform duration-160 ease-out group-active/check:scale-91">
        <span ref={box} className="relative grid size-full place-items-center overflow-hidden">
          <span
            aria-hidden
            className={cn(
              'absolute inset-0 rounded-[inherit] border-2 transition-colors duration-120',
              tinted ? 'border-current/60' : 'border-outline group-hover/check:border-primary',
            )}
          />
          <span ref={fill} aria-hidden className="absolute inset-0 rounded-[inherit] bg-primary" />
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="relative size-[68%] overflow-visible fill-none stroke-on-primary stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path ref={tick} d={TICK_PATH} pathLength={1} strokeDasharray={1} />
          </svg>
        </span>
      </span>
    </button>
  )
}

/** The words beside the box. They go quiet as it fills, unless `keep` (on a highlight, which has its own colour). */
export const SpringWord = ({
  t,
  keep,
  className,
  children,
}: {
  t: MotionValue<number>
  keep?: boolean
  className?: string
  children: ReactNode
}) => {
  const word = useRef<HTMLSpanElement>(null)
  useDrawn(t, (value) => {
    const held = keep ? 0 : clamp01(value)
    if (word.current) word.current.style.color = held ? `color-mix(in srgb, var(--text-muted) ${held * 100}%, currentcolor)` : ''
  })
  return (
    <span ref={word} className={className}>
      {children}
    </span>
  )
}

/** The line through the words: a background as long as all their lines together, so it runs on from one to the next. */
export const SpringStrike = ({ t, children }: { t: MotionValue<number>; children: ReactNode }) => {
  const rule = useRef<HTMLSpanElement>(null)
  useDrawn(t, (value) => {
    const drawn = clamp01((clamp01(value) - STRIKE_LAG) / (RULE_END - STRIKE_LAG))
    if (rule.current) rule.current.style.backgroundSize = `${drawn * 100}% 1.5px`
  })
  return (
    <span
      ref={rule}
      className="bg-[linear-gradient(var(--strike,currentcolor),var(--strike,currentcolor))] bg-[length:0_1.5px] bg-[position:0_56%] bg-no-repeat"
    >
      {children}
    </span>
  )
}

export default SpringCheck
