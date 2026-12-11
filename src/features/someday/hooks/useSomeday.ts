'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { byPosition } from '@/domain/order/order'
import type { List, Tab } from '@/domain/tasks/types'
import { db } from '@/data'
import { buildList, toItem, type ListView } from '@/features/tasks/hooks/items'

export type ListWithTasks = List & { view: ListView }
export type SomedayView = { tabs: (Tab & { count: number })[]; lists: ListWithTasks[]; activeTab: string | null }

/** Tabs with their open-task counts, and the lists of the active tab with their tasks. */
export const useSomeday = (wantedTab: string | null): SomedayView | undefined =>
  useLiveQuery(async () => {
    const [tabs, lists, tasks] = await Promise.all([
      db.tabs.toArray(),
      db.lists.toArray(),
      db.tasks.where('list_id').above('').toArray(),
    ])
    const liveTabs = tabs.filter((t) => !t.deleted_at).sort(byPosition)
    const liveLists = lists.filter((l) => !l.deleted_at).sort(byPosition)
    const liveTasks = tasks.filter((t) => !t.deleted_at)
    const activeTab = liveTabs.find((t) => t.id === wantedTab)?.id ?? liveTabs[0]?.id ?? null

    const counted = liveTabs.map((tab) => {
      const ids = new Set(liveLists.filter((l) => l.tab_id === tab.id).map((l) => l.id))
      return { ...tab, count: liveTasks.filter((t) => ids.has(t.list_id!) && !t.done_at && t.kind === 'task').length }
    })

    const shown = liveLists.filter((l) => l.tab_id === activeTab)
    const ids = shown.flatMap((l) => liveTasks.filter((t) => t.list_id === l.id).map((t) => t.id))
    const [steps, links] = await Promise.all([db.steps.where('task_id').anyOf(ids).toArray(), db.links.where('task_id').anyOf(ids).toArray()])

    return {
      tabs: counted,
      activeTab,
      lists: shown.map((l) => ({
        ...l,
        view: buildList(liveTasks.filter((t) => t.list_id === l.id).map((t) => toItem(t, { steps, links }))),
      })),
    }
  }, [wantedTab])
