import type { Page } from '@playwright/test'
import { TODAY } from './fixtures'

const day = (n: number) => new Date(Date.parse(`${TODAY}T00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
export const SATURDAY = TODAY
export const SUNDAY = day(1)
export const MONDAY = day(2)

type Row = Record<string, unknown>
let n = 0
const task = (scheduled_on: string, text: string, more: Row = {}): Row => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  kind: 'task',
  text,
  scheduled_on,
  list_id: null,
  position: `a${String(n).padStart(4, '0')}`,
  done_at: null,
  highlight: null,
  notes: '',
  folded: false,
  series_id: null,
  occurrence_on: null,
  rolled_from: null,
  at_time: null,
  missed_on: null,
  settled_at_miss: null,
  created_at: '2026-10-01T09:00:00Z',
  updated_at: '',
  deleted_at: null,
  clocks: {},
  ...more,
})

/** A week from Monday to Friday: `picked` tasks a day, `done` of them finished, the rest dropped the day after. */
const week = (picked: number, done: number) =>
  [-5, -4, -3, -2, -1].flatMap((d) =>
    Array.from({ length: picked }, (_, i) =>
      i < done
        ? task(day(d), `Old ${d} ${i}`, { done_at: `${day(d)}T12:00:00Z` })
        : task(day(d + 1), `Old ${d} ${i}`, { deleted_at: `${day(d + 1)}T12:00:00Z`, missed_on: [day(d)] }),
    ),
  )
const before = () => task(day(-40), 'Long ago', { done_at: `${day(-40)}T12:00:00Z` })

/** Too much every day, one task that keeps moving, and a Monday with too much. */
export const heavy = () => [
  before(),
  ...week(8, 3),
  task(SATURDAY, 'Water the plants'),
  task(MONDAY, 'Call the bank', { missed_on: [day(-9), day(-8), day(-7), day(-6)] }),
  ...['Weekly plan', 'Groceries', 'Pay rent', 'Laundry', 'Haircut', 'Read', 'Call home'].map((t) => task(MONDAY, t)),
  task(MONDAY, 'Team notes'),
]
export const strong = () => [before(), ...week(4, 4), task(SATURDAY, 'Water the plants')]

/** Write tasks straight into the device database, then open Check-in. */
export const checkIn = async (page: Page, rows: Row[]) => {
  await page.evaluate(async (tasks) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('magpie')
      open.onsuccess = () => resolve(open.result)
      open.onerror = () => reject(open.error)
    })
    const tx = db.transaction('tasks', 'readwrite')
    for (const t of tasks) tx.objectStore('tasks').put(t)
    await new Promise((resolve) => (tx.oncomplete = resolve))
    db.close()
  }, rows)
  await page.reload()
  await page.getByRole('link', { name: 'Check-in' }).click()
}

export const pile = (page: Page, name: RegExp) => page.getByRole('group', { name: 'Your next seven days' }).getByRole('button', { name })
