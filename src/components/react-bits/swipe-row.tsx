'use client'

/*
 * SwipeRow from React Bits (https://reactbits.dev/micro/swipe-row).
 * Copyright (c) 2026 David Haz, MIT + Commons Clause (LICENSE.md in this folder): fine inside an app, not to be
 * sold or shared on its own.
 *
 * Kept: the finger mapping with its rubber band and knee, the projected throw, the springs, the first action
 * spreading over the row where letting go means it, and the fold.
 * Changed: left only and touch only (a mouse drags tasks here); as tall as its content instead of a fixed height;
 * open or not is the caller's; a tap on an open row, or anywhere else, only closes it; nothing is drawn or clipped
 * while it rests, so a selected row keeps its ring; a row caught on its way back still gets there; a finger that
 * rested before letting go is not a flick; gives way when its row is picked up; actions bring their own icons and
 * colours as classes; no shadows. The hidden "actions" button is gone: the task toolbar offers the same actions.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react'
import { cn } from '@/lib/cn'

const HYST = 10
const FLICK = 110
const DECEL = 0.998
const VMAX = 1500
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]
const SPRING_UI = { type: 'spring' as const, duration: 0.3, bounce: 0 }
const SNAP_BOUNCE = 0.2
const RESISTANCE = 0.55
const COLLAPSE_MS = 200
const COMMIT_AT = 0.6
/** Later than this after its last move, the finger was resting. */
const RESTED_MS = 80

export type SwipeAction = { id: string; label: string; icon: ReactNode; className: string; onSelect: () => void }

type Props = {
  children: ReactNode
  /** The first is at the edge, and is what a full swipe does. It takes the row away; the others leave it. */
  actions: [SwipeAction, ...SwipeAction[]]
  actionWidth?: number
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The finger passed the point where letting go does the first action, in either direction. */
  onNotch?: () => void
  disabled?: boolean
}

type Sample = [at: number, exposed: number]
type Grip = { id: number; x0: number; y0: number; grab: number | null; hist: Sample[] }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const rubber = (o: number, dim: number, c: number) => (o * dim * c) / (dim + c * Math.abs(o))
const unrubber = (y: number, dim: number, c: number) => (y * dim) / (c * Math.max(1, dim - Math.abs(y)))
const project = (v: number) => ((v / 1000) * DECEL) / (1 - DECEL)
const velocityOf = (hist: Sample[], now: number) => {
  if (hist.length < 2 || now - hist[hist.length - 1][0] > RESTED_MS) return 0
  const a = hist[0]
  const b = hist[hist.length - 1]
  return ((b[1] - a[1]) / Math.max(1, b[0] - a[0])) * 1000
}

const SwipeRow = ({ children, actions, actionWidth: A = 76, open, onOpenChange, onNotch, disabled = false }: Props) => {
  const reduce = useReducedMotion()
  const [primary, ...others] = actions
  const D = actions.length * A
  const c = RESISTANCE
  const [phase, setPhase] = useState<'idle' | 'committing' | 'collapsing'>('idle')

  const root = useRef<HTMLDivElement>(null)
  const w = useRef(360)
  const grip = useRef<Grip | null>(null)
  const unwatch = useRef<(() => void) | null>(null)
  const fold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const heading = useRef(0)
  // This tap only closed the row; it must not also select or tick the task.
  const swallow = useRef(false)

  const x = useMotionValue(0)
  const spread = useMotionValue(0)
  const spreading = useRef(false)
  const landed = useMotionValue(0)
  const commitPoint = () => Math.max(COMMIT_AT * w.current, D + A / 2)
  const canCommit = () => commitPoint() <= w.current
  const exposed = useTransform(x, (v) => -v)
  const surfaceXf = useTransform(x, (v) => (v ? `translateX(${v}px)` : 'none'))
  const railXf = useTransform(exposed, (e) => `translateX(${Math.max(0, D - e)}px)`)
  const shift = useTransform(() => spread.get() * Math.max(0, exposed.get() - A))
  const blockXf = useTransform(shift, (v) => `translateX(${-v}px)`)
  const glyphXf = useTransform(() => `translateX(${landed.get() * (shift.get() - (w.current - A) / 2)}px)`)

  // What is behind the row is only there while the row is away from its place.
  useMotionValueEvent(x, 'change', (v) => {
    const el = root.current
    if (!el) return
    if (v) el.dataset.moved = v < 0 ? 'out' : 'back'
    else delete el.dataset.moved
  })

  const map = (raw: number) => {
    const W = w.current
    if (raw < 0) return rubber(raw, W, c)
    if (raw <= D) return raw
    if (!canCommit()) return D + rubber(raw - D, W, c)
    const C = commitPoint()
    const knee = D + (C - D) / c
    return raw <= knee ? D + c * (raw - D) : C + rubber(raw - knee, W, c)
  }
  const inv = (ex: number) => {
    const W = w.current
    if (ex < 0) return unrubber(ex, W, c)
    if (ex <= D) return ex
    if (!canCommit()) return D + unrubber(ex - D, W, c)
    const C = commitPoint()
    const knee = D + (C - D) / c
    return ex <= C ? D + (ex - D) / c : knee + unrubber(ex - C, W, c)
  }

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    w.current = el.offsetWidth || w.current
    const observer = new ResizeObserver(() => (w.current = el.offsetWidth || w.current))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(
    () => () => {
      clearTimeout(fold.current)
      unwatch.current?.()
    },
    [],
  )

  const setOpen = (next: boolean) => {
    if (next !== open) onOpenChange(next)
  }
  const settle = (target: number, v = 0) => {
    heading.current = target
    if (reduce) return void animate(x, -target, { duration: 0.2, ease: EASE_OUT })
    animate(
      x,
      -target,
      Math.abs(v) >= FLICK
        ? { type: 'spring', duration: 0.4, bounce: SNAP_BOUNCE, velocity: -clamp(v, -VMAX, VMAX) }
        : { ...SPRING_UI, velocity: -v },
    )
  }
  const setSpread = (on: boolean) => {
    if (spreading.current === on) return
    spreading.current = on
    if (reduce) spread.set(on ? 1 : 0)
    else animate(spread, on ? 1 : 0, SPRING_UI)
    if (grip.current) onNotch?.()
  }
  const collapse = () => {
    const el = root.current
    if (!el) return
    // From its own height to nothing. The list below follows, and the task goes once there is nothing left to see.
    el.style.height = `${el.offsetHeight}px`
    void el.offsetHeight
    el.style.height = '0px'
    setPhase('collapsing')
    fold.current = setTimeout(primary.onSelect, COLLAPSE_MS)
  }
  const commit = (v = 0) => {
    setPhase('committing')
    setOpen(false)
    if (reduce) {
      spread.set(1)
      landed.set(1)
      void animate(x, -w.current, { duration: 0.2, ease: EASE_OUT }).then(collapse)
      return
    }
    if (spread.get() < 1) animate(spread, 1, SPRING_UI)
    animate(landed, 1, SPRING_UI)
    void animate(x, -w.current, { ...SPRING_UI, velocity: -v }).then(collapse)
  }

  // Opened or closed by the caller.
  useEffect(() => {
    if (grip.current || phase !== 'idle') return
    const target = open ? D : 0
    if (heading.current !== target) settle(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the target changes
  }, [open, D])

  // One row at a time, and never in the way: a touch anywhere else closes it.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && onOpenChange(false)
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [open, onOpenChange])

  const letGo = () => {
    grip.current = null
    unwatch.current?.()
    unwatch.current = null
  }
  // Picked up to be dragged: the finger is moving the whole row now.
  useEffect(() => {
    if (!disabled || phase !== 'idle' || (!grip.current && heading.current === 0)) return
    letGo()
    setSpread(false)
    setOpen(false)
    settle(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it is disabled
  }, [disabled])

  const move = (e: PointerEvent) => {
    const g = grip.current
    if (!g || g.id !== e.pointerId) return
    if (g.grab === null) {
      const dx = e.clientX - g.x0
      const dy = e.clientY - g.y0
      if (Math.abs(dx) < HYST || Math.abs(dx) < Math.abs(dy)) return
      g.grab = -(g.x0 + Math.sign(dx) * HYST) - inv(exposed.get())
    }
    const ex = map(-e.clientX - g.grab)
    x.set(-ex)
    g.hist.push([e.timeStamp, ex])
    if (g.hist.length > 4) g.hist.shift()
    setSpread(canCommit() && ex >= commitPoint())
  }
  const up = (e: PointerEvent) => {
    const g = grip.current
    if (!g || g.id !== e.pointerId) return
    letGo()
    if (e.type === 'pointercancel') {
      setSpread(false)
      settle(open ? D : 0)
      return
    }
    if (g.grab === null) {
      swallow.current = exposed.get() > A / 2
      setOpen(false)
      if (x.get()) settle(0)
      return
    }
    const ex = exposed.get()
    const v = velocityOf(g.hist, e.timeStamp)
    if (canCommit() && ex >= commitPoint()) return commit(v)
    const target = Math.abs(v) >= FLICK ? (v > 0 ? D : 0) : ex + project(v) > D / 2 ? D : 0
    setSpread(false)
    setOpen(target === D)
    settle(target, v)
  }
  const down = (e: ReactPointerEvent) => {
    swallow.current = false
    if (disabled || phase !== 'idle' || grip.current || e.pointerType === 'mouse' || !e.isPrimary) return
    x.stop()
    grip.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, grab: null, hist: [] }
    // On the window, so the finger may leave the row. `open` cannot change while it is held.
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    unwatch.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }

  // A sideways move is the row's: the browser must not make a scroll of it, whose fling would eat the next tap.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const onMove = (e: TouchEvent) => e.cancelable && grip.current?.grab != null && e.preventDefault()
    el.addEventListener('touchmove', onMove, { passive: false })
    return () => el.removeEventListener('touchmove', onMove)
  }, [])

  const act = (a: SwipeAction) => {
    if (phase !== 'idle') return
    if (a === primary) return commit()
    setOpen(false)
    settle(0)
    a.onSelect()
  }

  const glyph = (a: SwipeAction) => (
    <span className="grid justify-items-center gap-1 text-[12px] leading-none font-bold transition-transform duration-160 ease-out group-active/action:scale-92">
      {a.icon}
      {a.label}
    </span>
  )
  const button = 'group/action absolute top-0 grid h-full touch-manipulation place-items-center select-none'

  return (
    <div
      ref={root}
      data-swipe-row
      data-phase={phase}
      className="group/swipe relative transition-[height,opacity] duration-200 ease-out data-[moved]:overflow-x-clip data-[phase=collapsing]:overflow-hidden data-[phase=collapsing]:opacity-0"
    >
      <div
        className={cn(
          'invisible absolute inset-0 overflow-hidden rounded-row group-data-[moved=out]/swipe:visible',
          (others.at(-1) ?? primary).className,
        )}
        inert={!open || disabled}
      >
        <motion.div className="absolute inset-0" style={{ transform: railXf }}>
          {others.map((a, i) => (
            <button
              key={a.id}
              type="button"
              onClick={() => act(a)}
              className={cn(button, a.className)}
              style={{ width: A, right: (i + 1) * A }}
            >
              {glyph(a)}
            </button>
          ))}
          <motion.div
            className={cn('absolute top-0 h-full w-full', primary.className)}
            style={{ left: `calc(100% - ${A}px)`, transform: blockXf }}
          >
            <motion.button
              type="button"
              onClick={() => act(primary)}
              className={cn(button, 'left-0')}
              style={{ width: A, transform: glyphXf }}
            >
              {glyph(primary)}
            </motion.button>
          </motion.div>
        </motion.div>
      </div>
      <motion.div
        // Opaque only while it is moving, over what it uncovers.
        className="relative touch-pan-y rounded-row group-data-[moved]/swipe:bg-(--row-bg)"
        style={{ transform: surfaceXf }}
        onPointerDown={down}
        onClickCapture={(e: MouseEvent) => {
          if (!swallow.current) return
          swallow.current = false
          e.preventDefault()
          e.stopPropagation()
        }}
      >
        {children}
      </motion.div>
    </div>
  )
}

export default SwipeRow
