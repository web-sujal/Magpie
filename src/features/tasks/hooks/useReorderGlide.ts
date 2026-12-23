import { useLayoutEffect, useRef } from 'react'
import { glide } from '@/lib/motion'

/** Rows travelling further than this pass over others. */
const FAR = 60

/** The rows and where they belong, also while they are still gliding there: offsetTop does not count `translate`. */
const places = (list: HTMLElement | null, ids: string[]) =>
  new Map(([...(list?.children ?? [])] as HTMLElement[]).map((row, i) => [ids[i], { row, top: row.offsetTop }]))
const topsOf = (at: ReturnType<typeof places>) => new Map([...at].map(([id, { top }]) => [id, top]))

/**
 * When rows change place (ticked, moved, undone, one added above), they glide there instead of jumping.
 * `order` names the rows and what they show; the children of the returned ref must be the rows, in that order.
 * `still` skips the glide: a dragged row is already where the pointer left it.
 */
export const useReorderGlide = (ids: string[], order: string, still: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  const tops = useRef(new Map<string, number>())
  const now = useRef(ids)

  useLayoutEffect(() => {
    now.current = ids
    const at = places(ref.current, ids)
    for (const [id, { row, top }] of at) {
      const by = (tops.current.get(id) ?? top) - top
      if (by && !still) glide(row, { y: by, faint: Math.abs(by) > FAR })
    }
    tops.current = topsOf(at)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `order` covers `ids` (a new array each render); `still` only matters when it changes
  }, [order])

  // Rows also move without being reordered: text that wraps, a row folding away, a narrower window. Without this the
  // next glide would start from a place they left long ago.
  useLayoutEffect(() => {
    const list = ref.current
    if (!list || typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(() => (tops.current = topsOf(places(list, now.current))))
    seen.observe(list)
    return () => seen.disconnect()
  }, [])

  return ref
}
