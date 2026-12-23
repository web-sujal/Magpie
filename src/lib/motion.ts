/** Motion that CSS cannot do alone: gliding something from where it was to where it is now, or from under a finger. */
import { spring } from 'motion'

/**
 * The one spring for things that change place. Same clock as a tick (react-bits/spring-check), without its bounce, so
 * a task being ticked and its row travelling read as one motion.
 */
const VISUAL_DURATION = 0.24
export const SPRING = { type: 'spring', visualDuration: VISUAL_DURATION, bounce: 0 } as const
/** Its natural frequency. Heading home faster than this times the distance would overshoot. */
const OMEGA = (2 * Math.PI) / (VISUAL_DURATION * 1.2)

const FRAME_MS = 1000 / 60
/** Long enough for any distance on a screen; only a guard. */
const MOST_FRAMES = 90

/** A row passing over others thins out with its speed (px per s), so the text stays readable. Eased, so it never blinks. */
const FAINT = { from: 300, full: 1200, by: 0.5, ease: 0.16 }

/** An element's distance from its place, how fast that changes (px per s), and how solid it is. */
type State = { x: number; y: number; vx: number; vy: number; opacity: number }
const HOME: State = { x: 0, y: 0, vx: 0, vy: 0, opacity: 1 }

type Flight = { animation: Animation; frames: State[] }
const flights = new WeakMap<HTMLElement, Flight>()
/** Where a finger holds it. */
const held = new WeakMap<HTMLElement, State>()

const isStill = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches

/** How far an element is from its place right now, held or on its way. Read from the plan, so nothing is measured. */
export const offsetOf = (el: HTMLElement): State => {
  const flight = flights.get(el)
  if (!flight) return held.get(el) ?? HOME
  const at = Number(flight.animation.currentTime ?? 0) / FRAME_MS
  const [a, b] = [flight.frames[Math.floor(at)] ?? HOME, flight.frames[Math.floor(at) + 1]]
  if (!b) return a
  const mix = (from: number, to: number) => from + (to - from) * (at % 1)
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), vx: mix(a.vx, b.vx), vy: mix(a.vy, b.vy), opacity: mix(a.opacity, b.opacity) }
}

/** Something that changes along with it, like the dim behind a sheet. */
type Along = { el: HTMLElement; style: (at: { x: number; y: number }) => { opacity: string } }

const translate = ({ x, y }: State) => `${x}px ${y}px`

/**
 * Put an element this far from its place, as a finger holds it. Takes it over from any glide. Drawn with `translate`,
 * which nothing else here uses for motion, so a drag's `transform` on the same element never fights it.
 */
export const place = (el: HTMLElement, { x = 0, y = 0, along }: { x?: number; y?: number; along?: Along }) => {
  flights.get(el)?.animation.cancel()
  flights.delete(el)
  const at = { ...HOME, x, y }
  held.set(el, at)
  el.style.translate = x || y ? translate(at) : ''
  if (!along) return
  along.el.getAnimations().forEach((a) => a.cancel())
  Object.assign(along.el.style, along.style(at))
}

/** Stop an element where it is and hold it there. Its distance from home, for a finger to go on from. */
export const hold = (el: HTMLElement) => {
  const { x, y } = offsetOf(el)
  place(el, { x, y })
  return { x, y }
}

/** The spring on one axis, as one value and speed per frame. */
const travel = (from: number, to: number, speed: number) => {
  const towards = (to - from) * speed > 0
  const velocity = towards ? Math.sign(speed) * Math.min(Math.abs(speed), OMEGA * Math.abs(to - from)) : speed
  if (from === to && !velocity) return () => ({ at: to, speed: 0, done: true })
  const s = spring({ keyframes: [from, to], velocity, visualDuration: VISUAL_DURATION, bounce: 0 })
  return (ms: number) => {
    const { value, done } = s.next(ms)
    return { at: done ? to : value, speed: done ? 0 : (s.next(ms + 1).value - value) * 1000, done }
  }
}

type Trip = {
  from: State
  to: { x: number; y: number }
  faint?: boolean
  along?: Along
  /** Off the screen the last few pixels are not worth waiting for. */
  near?: number
  onRest?: () => void
}

/**
 * Fly an element along the spring. The whole way is worked out first and handed to the browser, so it stays smooth
 * while the page is busy drawing what changed.
 */
const fly = (el: HTMLElement, { from, to, faint, along, near = 0, onRest }: Trip) => {
  const across = travel(from.x, to.x, from.vx)
  const down = travel(from.y, to.y, from.vy)
  const fade = travel(from.opacity, 1, 0)
  const frames: State[] = [from]
  for (let i = 1; i < MOST_FRAMES; i++) {
    const [x, y] = [across(i * FRAME_MS), down(i * FRAME_MS)]
    const over = Math.min(1, Math.max(0, (Math.abs(y.speed) - FAINT.from) / (FAINT.full - FAINT.from)))
    const was = frames[i - 1].opacity
    const opacity = faint ? was + (1 - FAINT.by * over - was) * FAINT.ease : fade(i * FRAME_MS).at
    frames.push({ x: x.at, y: y.at, vx: x.speed, vy: y.speed, opacity })
    if (x.done && y.done && opacity > 0.98) break
    if (Math.abs(to.y - y.at) < near) break
  }
  frames.push({ ...HOME, ...to })

  place(el, { ...to, along })
  if (typeof el.animate !== 'function') return onRest?.()
  const options = { duration: (frames.length - 1) * FRAME_MS }
  const animation = el.animate(
    frames.map((f) => ({ translate: translate(f), opacity: f.opacity })),
    options,
  )
  along?.el.animate(frames.map(along.style), options)
  const flight = { animation, frames }
  flights.set(el, flight)
  animation.onfinish = () => {
    if (flights.get(el) !== flight) return
    flights.delete(el)
    onRest?.()
  }
}

type By = {
  /** Its place has just moved by this much the other way: it stays where it is on screen, and glides from there. */
  x?: number
  y?: number
  /** New content in the same place: starts this faint. */
  opacity?: number
  /** Speed it already has (px per s), when a finger let it go. Otherwise it keeps the speed it is gliding with. */
  vx?: number
  vy?: number
  faint?: boolean
} & Pick<Trip, 'along' | 'onRest'>

/**
 * Take an element home. Only `translate` and opacity move, so nothing reflows. Called again on the way, it adds the
 * new distance to what is left and keeps its speed: no restart, no jump. Under reduced motion it is simply there.
 */
export const glide = (el: HTMLElement | null, { x = 0, y = 0, opacity, vx, vy, ...rest }: By) => {
  if (!el) return
  if (isStill()) {
    place(el, {})
    return rest.onRest?.()
  }
  const now = offsetOf(el)
  const from = { x: now.x + x, y: now.y + y, vx: vx ?? now.vx, vy: vy ?? now.vy, opacity: opacity ?? now.opacity }
  fly(el, { from, to: { x: 0, y: 0 }, ...rest })
}

/** Send an element down and away by `y`, at the speed it was let go with, or has. */
export const sendDown = (el: HTMLElement, y: number, { vy, ...rest }: { vy?: number } & Pick<Trip, 'along' | 'onRest'>) => {
  if (isStill()) return rest.onRest?.()
  const now = offsetOf(el)
  fly(el, { from: { ...now, vy: vy ?? now.vy }, to: { x: 0, y }, near: 4, ...rest })
}

/** Later than this after its last move, a finger was resting: letting go is not a flick. */
const RESTED_MS = 80

/** The speed of a finger over its last few moves (px per s). One pair of moves is too rough: phones repeat the last one. */
export const speedometer = () => {
  let seen: [at: number, place: number][] = []
  return {
    reset: () => (seen = []),
    add: (at: number, place: number) => (seen = [...seen.slice(-3), [at, place]]),
    read: (now: number) => {
      const [first, last] = [seen[0], seen.at(-1)]
      if (!first || !last || first === last || now - last[0] > RESTED_MS) return 0
      return ((last[1] - first[1]) / Math.max(1, last[0] - first[0])) * 1000
    },
  }
}
