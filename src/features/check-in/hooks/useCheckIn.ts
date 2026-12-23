'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '@/data'
import { lookAtWeek, stuckTasks, type Week } from '@/domain/check-in/check-in'
import { daysFrom, type Day } from '@/domain/dates/dates'
import type { Task } from '@/domain/tasks/types'
import { useDays } from '@/features/days/hooks/useDays'
import { useToday } from '@/features/shell/hooks/useToday'
import type { Item } from '@/features/tasks/hooks/items'

/** One of the coming seven days: what is on it, headings left out. */
export type Plan = { day: Day; done: Item[]; open: Item[]; size: number }

export type Mood = 'first' | 'bad' | 'steady' | 'good'

export type CheckIn = {
  today: Day
  week: Week
  stuck: Task[]
  plans: Plan[]
  /** The first coming day with more than fits. Today is left alone. */
  over: Plan | undefined
  mood: Mood
  /** The week was bad, and everything that could be fixed was fixed today. */
  sorted: boolean
  /** Something was decided here today. */
  decided: boolean
  /** Good news not celebrated yet, to be told once. */
  news: string | null
}

/** Everything the Check-in page shows, live. Undefined until it is read. */
export const useCheckIn = (): CheckIn | undefined => {
  const today = useToday()
  const next = useMemo(() => daysFrom(today, 7), [today])
  const views = useDays(next, today)
  const read = useLiveQuery(async () => {
    const [tasks, series] = await Promise.all([db.tasks.toArray(), db.series.toArray()])
    return { week: lookAtWeek(tasks, series, today), stuck: stuckTasks(tasks) }
  }, [today])
  const memory = useLiveQuery(async () => ({ decidedOn: await db.getMeta('decidedOn'), celebrated: await db.getMeta('celebrated') }), [])
  if (!views || !read || !memory) return undefined

  const { week, stuck } = read
  const plans = views.map(({ day, open, done }) => {
    const tasks = open.filter((t) => t.kind === 'task')
    return { day, done, open: tasks, size: tasks.length + done.length }
  })
  const over = plans.slice(1).find((p) => p.size > week.limit.count)
  const decided = memory.decidedOn === today
  const bad = week.verdict === 'heavy' || week.verdict === 'slow'
  const sorted = bad && decided && !stuck.length && !over
  const mood = week.verdict === 'first' ? 'first' : week.verdict === 'strong' || sorted ? 'good' : bad ? 'bad' : 'steady'
  const news = mood === 'good' ? `${sorted ? 'sorted' : 'strong'}:${week.days[0].day}` : null
  return { today, week, stuck, plans, over, mood, sorted, decided, news: news === memory.celebrated ? null : news }
}
