'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { byPosition } from '@/domain/order/order'
import { searchTasks } from '@/domain/tasks/search'
import { db } from '@/data'

export type Destination = { id: string; name: string; tabId: string; tab: string }

const LIMIT = 50

/**
 * Tasks matching the query, and the live Someday lists. Everything is read once
 * and searched as you type, so Enter never acts on an older query's results.
 * Undefined while that first read runs.
 */
export const useSearch = (query: string) => {
  const data = useLiveQuery(async () => {
    const [tabs, lists, tasks, steps, links] = await Promise.all([
      db.tabs.toArray(),
      db.lists.toArray(),
      db.tasks.toArray(),
      db.steps.toArray(),
      db.links.toArray(),
    ])
    const destinations = tabs
      .filter((t) => !t.deleted_at)
      .sort(byPosition)
      .flatMap((t) =>
        lists
          .filter((l) => l.tab_id === t.id && !l.deleted_at)
          .sort(byPosition)
          .map((l): Destination => ({ id: l.id, name: l.name, tabId: t.id, tab: t.name })),
      )
    return { tasks, steps, links, destinations }
  }, [])

  return useMemo(() => data && { found: searchTasks(data, query, LIMIT), destinations: data.destinations }, [data, query])
}
