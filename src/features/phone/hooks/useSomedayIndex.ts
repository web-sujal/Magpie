'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { byPosition } from '@/domain/order/order'
import type { List, Tab } from '@/domain/tasks/types'
import { db } from '@/data'

export type IndexList = List & { count: number }
export type IndexTab = Tab & { lists: IndexList[] }

/** Every tab with its lists and their open-task counts, for the phone's Someday index and the composer. */
export const useSomedayIndex = (): IndexTab[] | undefined =>
  useLiveQuery(async () => {
    const [tabs, lists, tasks] = await Promise.all([db.tabs.toArray(), db.lists.toArray(), db.tasks.where('list_id').above('').toArray()])
    const open = tasks.filter((t) => !t.deleted_at && !t.done_at && t.kind === 'task')
    const liveLists = lists.filter((l) => !l.deleted_at).sort(byPosition)
    return tabs
      .filter((t) => !t.deleted_at)
      .sort(byPosition)
      .map((tab) => ({
        ...tab,
        lists: liveLists.filter((l) => l.tab_id === tab.id).map((l) => ({ ...l, count: open.filter((t) => t.list_id === l.id).length })),
      }))
  }, [])
