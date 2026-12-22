import { useLayoutEffect, useRef } from 'react'
import { glide } from '@/lib/motion'

/** Rows travelling further than this pass over others, so they start faint to keep the text readable. */
const FAR = 60

/**
 * When rows change place (ticked, moved, undone, one added above), they glide there instead of jumping.
 * `order` names the rows and what they show; the children of the returned ref must be the rows, in that order.
 * `still` skips the glide: a dragged row is already where the pointer left it.
 */
export const useReorderGlide = (ids: string[], order: string, still: boolean) => {
  const ref = useRef<HTMLDivElement>(null)
  const tops = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    const rows = [...(ref.current?.children ?? [])] as HTMLElement[]
    const next = new Map(rows.map((row, i) => [ids[i], row.offsetTop]))
    rows.forEach((row, i) => {
      const from = tops.current.get(ids[i])
      const by = from === undefined ? 0 : from - row.offsetTop
      if (by && !still) glide(row, { y: by, opacity: Math.abs(by) > FAR ? 0.35 : 1 })
    })
    tops.current = next
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `order` covers `ids` (a new array each render); `still` only matters when it changes
  }, [order])

  return ref
}
