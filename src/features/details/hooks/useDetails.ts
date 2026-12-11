'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { byPosition } from '@/domain/order/order'
import type { Link, List, Series, Step } from '@/domain/tasks/types'
import { db } from '@/data'
import type { TaskRef } from '@/data/commands/tasks'
import { projectedItem, toItem, type Item } from '@/features/tasks/hooks/items'

export type Details = { task: Item; steps: Step[]; links: Link[]; series: Series | null; list: List | null }

/** Everything the details panel shows for one task, live. Undefined while loading; null once it is gone. */
export const useDetails = (ref: TaskRef | null): Details | null | undefined =>
  useLiveQuery(async () => {
    if (!ref) return null
    const id = typeof ref === 'string' ? ref : ref.id
    const stored = await db.tasks.get(id)
    const [steps, links] = await Promise.all([
      db.steps.where('task_id').equals(id).toArray(),
      db.links.where('task_id').equals(id).toArray(),
    ])
    const liveSteps = steps.filter((s) => !s.deleted_at).sort(byPosition)
    const liveLinks = links.filter((l) => !l.deleted_at).sort(byPosition)

    let task: Item
    if (stored) {
      if (stored.deleted_at) return null
      task = toItem(stored, { steps: liveSteps, links: liveLinks })
    } else if (typeof ref !== 'string') {
      const s = await db.series.get(ref.series_id)
      if (!s) return null
      task = projectedItem(ref, s)
    } else return null

    const series = task.series_id ? ((await db.series.get(task.series_id)) ?? null) : null
    const list = task.list_id ? ((await db.lists.get(task.list_id)) ?? null) : null
    return { task, steps: liveSteps, links: liveLinks, series, list }
  }, [typeof ref === 'string' ? ref : ref?.id])
