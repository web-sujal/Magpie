/** Motion that CSS cannot do alone: gliding something from where it was to where it is now. */

/** Matches --ease-out and --duration-move in globals.css. */
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'
const DURATION = 170

type From = { x?: number; y?: number; opacity?: number }

/**
 * Slide an element from an offset into its real place. Only transform and opacity move, so nothing
 * reflows, and a new glide replaces one still running. Does nothing under reduced motion.
 */
export const glide = (el: Element | null, { x = 0, y = 0, opacity = 1 }: From) => {
  if (!el || typeof el.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.getAnimations().forEach((a) => a.id === 'glide' && a.cancel())
  el.animate(
    [
      { transform: `translate(${x}px, ${y}px)`, opacity },
      { transform: 'none', opacity: 1 },
    ],
    {
      id: 'glide',
      duration: DURATION,
      easing: EASE,
    },
  )
}
