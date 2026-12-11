'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { parts, weekdayOf } from '@/domain/dates/dates'
import { byPosition } from '@/domain/order/order'
import { db } from '@/data'

export type Found = { id: string; text: string; where: string; scheduled_on: string | null; list_id: string | null }
export type Destination = { kind: 'list'; id: string; name: string; tab: string }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayLabel = (day: string) => {
  const w = weekdayOf(day)
  return `${w[0].toUpperCase()}${w.slice(1)} ${parts(day).date} ${MONTHS[parts(day).month - 1]}`
}

/** Open tasks whose text contains the query, and the Someday lists (for "move to"). */
export const useSearch = (query: string) =>
  useLiveQuery(async () => {
    const q = query.trim().toLowerCase()
    const [tabs, lists] = await Promise.all([db.tabs.toArray(), db.lists.toArray()])
    const liveTabs = tabs.filter((t) => !t.deleted_at)
    const liveLists = lists.filter((l) => !l.deleted_at && liveTabs.some((t) => t.id === l.tab_id))
    const tabName = (id: string) => liveTabs.find((t) => t.id === id)?.name ?? ''
    const listName = (id: string | null) => liveLists.find((l) => l.id === id)?.name ?? 'Someday'

    const found: Found[] = q
      ? (
          await db.tasks
            .filter((t) => !t.deleted_at && !t.done_at && t.text.toLowerCase().includes(q))
            .limit(8)
            .toArray()
        ).map((t) => ({
          id: t.id,
          text: t.text,
          where: t.scheduled_on ? dayLabel(t.scheduled_on) : listName(t.list_id),
          scheduled_on: t.scheduled_on,
          list_id: t.list_id,
        }))
      : []

    const destinations: Destination[] = liveTabs
      .sort(byPosition)
      .flatMap((t) => liveLists.filter((l) => l.tab_id === t.id).sort(byPosition))
      .map((l) => ({ kind: 'list', id: l.id, name: l.name, tab: tabName(l.tab_id) }))

    return { found, destinations }
  }, [query])
