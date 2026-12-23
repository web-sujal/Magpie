'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { project, takenBy } from '@/domain/repeat/occurrences'
import type { Day } from '@/domain/dates/dates'
import { db } from '@/data'
import { buildList, projectedItem, toItem, type ListView } from '@/features/tasks/hooks/items'

export type DayView = ListView & { day: Day }

/** Live view of the given days: stored tasks plus projected repeats, in display order. */
export const useDays = (days: Day[], today: Day): DayView[] | undefined =>
  useLiveQuery(async () => {
    const [tasks, series, repeated] = await Promise.all([
      db.tasks.where('scheduled_on').anyOf(days).toArray(),
      db.series.toArray(),
      db.tasks.where('series_id').above('').toArray(),
    ])
    const live = tasks.filter((t) => !t.deleted_at)
    const ids = live.map((t) => t.id)
    const [steps, links] = await Promise.all([
      db.steps.where('task_id').anyOf(ids).toArray(),
      db.links.where('task_id').anyOf(ids).toArray(),
    ])
    const liveSeries = series.filter((s) => !s.deleted_at)
    const projections = project(liveSeries, days, today, takenBy(repeated))

    return days.map((day) => {
      const items = live.filter((t) => t.scheduled_on === day).map((t) => toItem(t, { steps, links, series }))
      for (const p of projections.filter((x) => x.day === day)) {
        items.push(
          projectedItem(
            p,
            liveSeries.find((s) => s.id === p.series_id)!,
          ),
        )
      }
      return { day, ...buildList(items) }
    })
  }, [days.join(','), today])
