import type { Day } from '../dates/dates'
import type { Link, Step, Task } from './types'

export type Found = {
  id: string
  text: string
  done: boolean
  scheduled_on: Day | null
  list_id: string | null
  /** Where it matched, when that was not the name. */
  snippet: string | null
}

/** When a task last changed on any device. `updated_at` is when the server got it, the same for everything sent together. */
const lastChange = (t: Task) => Object.values(t.clocks).reduce((a, b) => (a > b ? a : b), '')

const AROUND = 28

/** The words around a match, on one line. */
const snippetOf = (text: string, words: string[]) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  const at = Math.max(0, flat.toLowerCase().indexOf(words[0]))
  const start = at <= AROUND ? 0 : flat.indexOf(' ', at - AROUND) + 1
  const end = at + words[0].length + AROUND * 2
  return `${start > 0 ? '…' : ''}${flat.slice(start, end).trim()}${end < flat.length ? '…' : ''}`
}

/**
 * Every task, open or done, on any day or list, with all the words somewhere in
 * its name, notes, steps or links. Last changed first. A repeat shows only its
 * latest one, not every time it was done.
 */
export const searchTasks = (data: { tasks: Task[]; steps: Step[]; links: Link[] }, query: string, limit: number): Found[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const extras = new Map<string, string[]>()
  const add = (id: string, text: string) => extras.set(id, [...(extras.get(id) ?? []), text])
  for (const s of data.steps) if (!s.deleted_at) add(s.task_id, s.text)
  for (const l of data.links) if (!l.deleted_at) add(l.task_id, `${l.label} ${l.url}`)

  const found: Found[] = []
  const repeats = new Set<string>()
  const recent = data.tasks.map((t) => [lastChange(t), t] as const).sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
  for (const [, t] of recent) {
    if (found.length === limit) break
    if (t.deleted_at || (t.series_id && repeats.has(t.series_id))) continue
    const name = t.text.toLowerCase()
    const parts = [t.notes, ...(extras.get(t.id) ?? [])]
    const all = [name, ...parts].join('\n').toLowerCase()
    if (!words.every((w) => all.includes(w))) continue
    if (t.series_id) repeats.add(t.series_id)
    const elsewhere = words.filter((w) => !name.includes(w))
    const part = elsewhere.length ? parts.find((p) => p.toLowerCase().includes(elsewhere[0])) : undefined
    found.push({
      id: t.id,
      text: t.text,
      done: t.done_at !== null,
      scheduled_on: t.scheduled_on,
      list_id: t.list_id,
      snippet: part ? snippetOf(part, elsewhere) : null,
    })
  }
  return found
}
