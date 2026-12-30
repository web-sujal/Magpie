import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing'

/** Past this length a day's or list's keys are rewritten evenly. */
export const MAX_KEY_LENGTH = 50

type Positioned = { id: string; position: string }
type Orderable = Positioned & { done_at: string | null; kind?: 'task' | 'heading'; list_id?: string | null }

/** Text order, ties broken by id, so every device shows the same order. */
export const byPosition = (a: Positioned, b: Positioned) =>
  a.position < b.position ? -1 : a.position > b.position ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0

/** Done newest first; same time falls back to id. */
const byDoneDesc = (a: Orderable, b: Orderable) => (a.done_at! > b.done_at! ? -1 : a.done_at! < b.done_at! ? 1 : a.id < b.id ? -1 : 1)

/** On a day a done task makes way for what is left. A Someday list is a checklist: there it stays where it is. */
export const keepsPlace = (row: Pick<Orderable, 'done_at' | 'list_id'>) => !row.done_at || !!row.list_id

/** What keeps its place, by position (in a list that includes the done ones), then a day's done tasks, most recently done on top. */
export const sortForDisplay = <T extends Orderable>(rows: readonly T[]) => {
  const open = rows.filter(keepsPlace).sort(byPosition)
  const done = rows.filter((r) => !keepsPlace(r)).sort(byDoneDesc)
  return { open, done }
}

/** Key for a new row at the end. Done rows count too: their place is still theirs if they are reopened. */
export const keyAtEnd = (rows: readonly Positioned[]) => generateKeyBetween([...rows].sort(byPosition).at(-1)?.position ?? null, null)

/** Key for the top of a day or list. */
export const keyAtTop = (rows: readonly Positioned[]) => {
  const first = [...rows].sort(byPosition)[0]
  return generateKeyBetween(null, first?.position ?? null)
}

export type Placement = {
  /** The moved row's new key. */
  position: string
  /** Other rows that had to be re-keyed (rare: tied neighbours or keys grown too long). */
  rekeyed: Positioned[]
}

/**
 * Place a row at `index` among `others` (already sorted, the moved row left out).
 * The same neighbours always give the same key.
 */
export const placeAt = (others: readonly Positioned[], index: number): Placement => {
  const prev = others[index - 1]?.position ?? null
  const next = others[index]?.position ?? null

  if (prev === null || next === null || prev < next) {
    const position = generateKeyBetween(prev, next)
    if (position.length <= MAX_KEY_LENGTH) return { position, rekeyed: [] }
  }

  // Tied or overgrown keys: rewrite the whole day or list evenly, moved row included.
  const keys = generateNKeysBetween(null, null, others.length + 1)
  const rekeyed: Positioned[] = []
  others.forEach((row, i) => {
    const key = keys[i < index ? i : i + 1]
    if (key !== row.position) rekeyed.push({ id: row.id, position: key })
  })
  return { position: keys[index], rekeyed }
}

/** Place `count` rows together at `index` (a folded heading with its tasks). */
export const placeManyAt = (
  others: readonly Positioned[],
  index: number,
  count: number,
): { positions: string[]; rekeyed: Positioned[] } => {
  const prev = others[index - 1]?.position ?? null
  const next = others[index]?.position ?? null
  if (prev === null || next === null || prev < next) {
    const positions = generateNKeysBetween(prev, next, count)
    if (positions.every((p) => p.length <= MAX_KEY_LENGTH)) return { positions, rekeyed: [] }
  }
  const keys = generateNKeysBetween(null, null, others.length + count)
  const rekeyed: Positioned[] = []
  others.forEach((row, i) => {
    const key = keys[i < index ? i : i + count]
    if (key !== row.position) rekeyed.push({ id: row.id, position: key })
  })
  return { positions: keys.slice(index, index + count), rekeyed }
}

export type HeadingGroup<T> = { heading: T | null; tasks: T[] }

/**
 * A heading owns the tasks below it up to the next heading.
 * Tasks above the first heading belong to no heading.
 */
export const groupByHeadings = <T extends Orderable>(openSorted: readonly T[]): HeadingGroup<T>[] => {
  const groups: HeadingGroup<T>[] = [{ heading: null, tasks: [] }]
  for (const row of openSorted) {
    if (row.kind === 'heading') groups.push({ heading: row, tasks: [] })
    else groups.at(-1)!.tasks.push(row)
  }
  return groups[0].tasks.length === 0 ? groups.slice(1) : groups
}

/** The day's count: tasks only, folded or not. */
export const countTasks = (rows: readonly Orderable[]) => rows.filter((r) => r.kind !== 'heading').length
