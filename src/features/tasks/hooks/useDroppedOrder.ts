import { arrayMove } from '@dnd-kit/sortable'
import { createContext, useContext, useState } from 'react'

/** The drop being saved: which row, onto which row or list. The drag layer provides it. */
export type Dropped = { active: string; over: string; height: number; /** The tab a list just left. */ left?: string }
export const DroppedContext = createContext<Dropped | null>(null)

/** Dropped in another tab: a list stays out of sight here until it is really gone, instead of blinking back. */
export const useJustLeft = (id: string, tab: string) => {
  const drop = useContext(DroppedContext)
  return drop?.active === id && drop.left === tab
}

/**
 * Keeps a list as the drop left it while the move is being saved. Without this it snaps back to its
 * old order for a few frames, until the database answers. `container` is the list's own drop id and
 * `open` its number of open rows, where a drop on the list itself lands.
 */
export const useDroppedOrder = (ids: string[], open: number, container: string, stored: string) => {
  const drop = useContext(DroppedContext)
  const [seen, setSeen] = useState({ drop, stored })
  if (seen.drop !== drop) setSeen({ drop, stored })

  const to = !drop ? -1 : drop.over === container ? open - 1 : ids.indexOf(drop.over)
  // The rows already sit where the drop put them, so they must not glide there again.
  const here = to >= 0
  // Any change in the stored rows since the drop means the move has landed.
  const landed = seen.drop === drop && seen.stored !== stored
  if (!drop || !here || landed) return { ids, gap: null, here }

  const from = ids.indexOf(drop.active)
  if (from >= 0) return { ids: arrayMove(ids, from, to), gap: null, here }
  return { ids, gap: drop.over === container ? null : { at: to, height: drop.height }, here }
}
