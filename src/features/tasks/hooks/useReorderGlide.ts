import { useLayoutEffect, useRef } from 'react'
import { glide } from '@/lib/motion'

/** Rows travelling further than this pass over others. */
const FAR = 60

/** Its rows, without a field that is open between them. */
const rowsIn = (list: HTMLElement | null) => ([...(list?.children ?? [])] as HTMLElement[]).filter((el) => !('between' in el.dataset))

/** The rows and where they belong, also while they are still gliding there: offsets do not count `translate`. */
const places = (list: HTMLElement | null, ids: string[]) =>
  new Map(rowsIn(list).map((row, i) => [ids[i], { row, x: row.offsetLeft, y: row.offsetTop }]))
const spotsOf = (at: ReturnType<typeof places>) => new Map([...at].map(([id, { x, y }]) => [id, { x, y }]))

/**
 * When rows change place (ticked, moved, undone, one added above), they glide there instead of jumping.
 * `order` names the rows and what they show; the children of the returned ref must be the rows, in that order.
 * `still` skips the glide: a dragged row is already where the pointer left it.
 */
export const useReorderGlide = (ids: string[], order: string, still: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  const spots = useRef(new Map<string, { x: number; y: number }>())
  const now = useRef(ids)

  useLayoutEffect(() => {
    now.current = ids
    const at = places(ref.current, ids)
    for (const [id, { row, x, y }] of at) {
      const was = spots.current.get(id) ?? { x, y }
      const by = { x: was.x - x, y: was.y - y }
      if ((by.x || by.y) && !still) glide(row, { ...by, faint: Math.abs(by.y) > FAR })
    }
    spots.current = spotsOf(at)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `order` covers `ids` (a new array each render); `still` only matters when it changes
  }, [order])

  // Rows also move without being reordered: text that wraps, a row folding away, a narrower window. Without this the
  // next glide would start from a place they left long ago.
  useLayoutEffect(() => {
    const list = ref.current
    if (!list || typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(() => (spots.current = spotsOf(places(list, now.current))))
    seen.observe(list)
    return () => seen.disconnect()
  }, [])

  return ref
}
