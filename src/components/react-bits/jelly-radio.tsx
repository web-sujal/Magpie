'use client'

/*
 * JellyRadio from React Bits (https://reactbits.dev/micro/jelly-radio).
 * Copyright (c) 2026 David Haz, MIT + Commons Clause (LICENSE.md in this folder): fine inside an app, not to be
 * sold or shared on its own.
 *
 * Kept: the springs, the way the picked chip swells and shoves the others aside, the stagger, the keyboard.
 * Changed: always controlled; nothing chosen is possible (every chip at rest); a choice made elsewhere moves too,
 * instead of jumping; `fill` shares the width between the chips; each item brings its own colours as classes; no
 * shadows; arrow keys stay here instead of reaching the app's shortcuts.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { animate, motion, motionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { cn } from '@/lib/cn'

export type JellyItem = {
  value: string
  label: ReactNode
  /** Colours at rest and when picked. */
  className: string
  activeClassName: string
}

type Props = {
  items: JellyItem[]
  /** null: nothing chosen. */
  value: string | null
  onChange: (value: string) => void
  label: string
  /** Chips share the whole width equally. */
  fill?: boolean
  gap?: number
  swell?: number
  barge?: number
  shrink?: number
  /** Size and shape of a chip. */
  chipClassName?: string
  className?: string
}

type ChipValues = { x: MotionValue<number>; sx: MotionValue<number>; sy: MotionValue<number> }

const JELLY = 1
const BOUNCE = 0.25
const STAGGER = 22
const STIFFNESS = 580

const spring = (k: number, m: number, bounce: number) => ({
  type: 'spring' as const,
  stiffness: k,
  damping: 2 * Math.sqrt(k * m) * (1 - bounce),
  mass: m,
})

const newValues = (): ChipValues => ({ x: motionValue(0), sx: motionValue(1), sy: motionValue(1) })

const JellyRadio = ({
  items,
  value,
  onChange,
  label,
  fill,
  gap = 8,
  swell = 0.2,
  barge = 6,
  shrink = 0.05,
  chipClassName,
  className,
}: Props) => {
  const at = items.findIndex((it) => it.value === value)
  const tabStop = Math.max(0, at)
  const reduce = useReducedMotion()
  const group = useRef<HTMLDivElement>(null)
  const widths = useRef<number[]>([])
  const [values] = useState(() => items.map(newValues))
  // The chip the springs are heading for. A tap moves them at once; the saved value follows a moment later.
  const applied = useRef(at)

  const chips = () => [...(group.current?.children ?? [])] as HTMLElement[]

  const apply = (sel: number, instant: boolean) => {
    const push = sel < 0 ? 0 : ((widths.current[sel] ?? 0) * swell) / 2 + barge
    values.forEach((mv, i) => {
      const far = sel < 0 ? 0 : Math.abs(i - sel)
      const x = sel < 0 ? 0 : Math.sign(i - sel) * push * (far < 2 ? 1 : 0.72)
      const s = sel < 0 ? 1 : i === sel ? 1 + swell : 1 - shrink / far
      if (instant || reduce) {
        mv.x.jump(x)
        mv.sx.jump(s)
        mv.sy.jump(s)
        return
      }
      const k = STIFFNESS * (1 - 0.12 * Math.min(far, 3))
      const inFlight = mv.x.isAnimating() || mv.sx.isAnimating() || mv.sy.isAnimating()
      const delay = inFlight ? 0 : (far * STAGGER) / 1000
      animate(mv.x, x, { ...spring(k, 0.9, BOUNCE), delay })
      animate(mv.sx, s, { ...spring(k * (1 + 0.24 * JELLY), 0.9 - 0.1 * JELLY, Math.min(0.85, BOUNCE + 0.3 * JELLY)), delay })
      animate(mv.sy, s, { ...spring(k * (1 - 0.14 * JELLY), 0.9 + 0.05 * JELLY, BOUNCE), delay: delay + 0.032 * JELLY })
    })
  }

  useLayoutEffect(() => {
    const el = group.current
    if (!el) return
    const settle = () => {
      const all = chips()
      widths.current = all.map((chip) => chip.offsetWidth)
      // Room for the widest chip to swell at either end.
      el.style.setProperty('--jr-pad-x', `${Math.ceil((Math.max(0, ...widths.current) * swell * 1.3) / 2 + barge) + 2}px`)
      el.style.setProperty('--jr-pad-y', `${Math.ceil(((all[0]?.offsetHeight ?? 0) * swell) / 2) + 2}px`)
      // Chips that share the width have just become a little narrower.
      if (fill) widths.current = all.map((chip) => chip.offsetWidth)
      apply(applied.current, true)
    }
    settle()
    // The width only: a swell never changes it, so this cannot cut one short.
    let width = el.offsetWidth
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width) return
      width = el.offsetWidth
      settle()
    })
    observer.observe(el)
    let gone = false
    void document.fonts?.ready.then(() => !gone && settle())
    return () => {
      gone = true
      observer.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measured again only when the sizes change
  }, [fill, gap, swell, barge, shrink])

  useEffect(() => {
    if (applied.current === at) return
    applied.current = at
    apply(at, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moves only when the choice does
  }, [at])

  const commit = (i: number, instant: boolean) => {
    if (i === at) return
    applied.current = i
    apply(i, instant)
    onChange(items[i].value)
  }

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const n = items.length
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (i + 1) % n
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? (i - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : e.key === ' ' || e.key === 'Enter'
                ? i
                : null
    if (next === null) return
    e.preventDefault()
    e.stopPropagation()
    commit(next, false)
    chips()[next]?.querySelector('button')?.focus()
  }

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      style={{ gap }}
      className={cn('items-center px-(--jr-pad-x) py-(--jr-pad-y) select-none', fill ? 'flex' : 'inline-flex', className)}
    >
      {items.map((it, i) => (
        <Chip key={it.value} mv={values[i]} className={fill ? 'min-w-0 flex-1' : 'shrink-0'}>
          <button
            type="button"
            role="radio"
            aria-checked={i === at}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={(e) => commit(i, e.detail === 0)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'grid w-full touch-manipulation place-items-center leading-none font-bold whitespace-nowrap transition-[scale,background-color,color,box-shadow] duration-160 ease-out active:scale-97',
              chipClassName,
              i === at ? it.activeClassName : it.className,
            )}
          >
            {it.label}
          </button>
        </Chip>
      ))}
    </div>
  )
}

const Chip = ({ mv, className, children }: { mv: ChipValues; className: string; children: ReactNode }) => {
  const transform = useTransform(() => `translateX(${mv.x.get()}px) scale(${mv.sx.get()}, ${mv.sy.get()})`)
  return (
    <motion.div style={{ transform }} className={className}>
      {children}
    </motion.div>
  )
}

export default JellyRadio
