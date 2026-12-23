'use client'

import { useState } from 'react'
import { addDays, daysFrom, type Day } from '@/domain/dates/dates'
import type { Time } from '@/domain/dates/time'
import type { QuickAdd } from '@/domain/tasks/quick-add'
import type { Highlight } from '@/domain/tasks/types'

export type DemoTask = {
  id: number
  day: Day
  text: string
  time?: Time | null
  repeats?: boolean
  highlight?: Highlight
  done?: boolean
  /** Typed here, so it flies in from the field. */
  typed?: boolean
}

/** As many as a column on the page has room for. */
const MOST_ROWS = 5

const sample = (today: Day): DemoTask[] =>
  [
    { day: today, text: 'Send Priya the invoice', highlight: 'amber' as const },
    { day: today, text: 'Return the library books' },
    { day: today, text: 'Morning run', done: true },
    { day: addDays(today, 1), text: 'Pick up the cake' },
    { day: addDays(today, 2), text: 'Finish the pitch deck', highlight: 'red' as const },
    { day: addDays(today, 2), text: 'Pay rent' },
    { day: addDays(today, 3), text: 'Long walk, no phone' },
  ].map((task, i) => ({ ...task, id: i }))

/** A small planner that forgets everything: three days, and a fourth that becomes whichever later day was typed. */
export const useBoard = (today: Day) => {
  const [tasks, setTasks] = useState(() => sample(today))
  const [later, setLater] = useState(() => addDays(today, 3))

  const add = ({ text, day, time, also, repeat }: QuickAdd) => {
    const on = day ?? today
    if (on > addDays(today, 2)) setLater(on)
    setTasks((now) => [
      ...now,
      ...[time, ...also].map((at, i) => ({ id: now.length + i, day: on, text, time: at, repeats: !!repeat, typed: true })),
    ])
    return on
  }

  const toggle = (id: number) => setTasks((now) => now.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))

  const columns = [...daysFrom(today, 3), later].map((day) => {
    const all = tasks.filter((t) => t.day === day)
    return {
      day,
      tasks: [...all.filter((t) => !t.done), ...all.filter((t) => t.done)].slice(-MOST_ROWS),
      open: all.filter((t) => !t.done).length,
    }
  })
  return { columns, add, toggle }
}
