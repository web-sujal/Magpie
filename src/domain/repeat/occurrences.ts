import { v5 as uuidv5 } from 'uuid'
import { addDays, daysFrom, startOfWeek, type Day } from '../dates/dates'
import { latestBefore, occursOn, type SeriesDates } from './rule'

/** Fixed namespace so every device derives the same occurrence id. Never change it. */
const OCCURRENCE_NAMESPACE = '6f1c9d2e-4b7a-4c3e-9f5d-8a2b1c0e7d64'

/** Two devices touching the same occurrence create the same row. */
export const occurrenceId = (seriesId: string, day: Day) => uuidv5(`${seriesId}:${day}`, OCCURRENCE_NAMESPACE)

export type SeriesLike = SeriesDates & { id: string; text: string; deleted_at: string | null }

export const takenKey = (seriesId: string, day: Day) => `${seriesId}|${day}`

/** Every stored occurrence, deleted or moved ones included, by `takenKey`: true while it is still to do. */
export type TakenOccurrences = ReadonlyMap<string, boolean>
export const takenBy = (
  rows: readonly { series_id: string | null; occurrence_on: Day | null; done_at: string | null; deleted_at?: string | null }[],
): TakenOccurrences =>
  new Map(
    rows.flatMap((r) => (r.series_id && r.occurrence_on ? [[takenKey(r.series_id, r.occurrence_on), !r.done_at && !r.deleted_at]] : [])),
  )

/** An occurrence not stored yet. `day` is where it shows; for a weekly goal that is not its `occurrence_on`. */
export type Projection = { series_id: string; occurrence_on: Day; id: string; day: Day }

const projection = (s: SeriesLike, occurrence_on: Day, day = occurrence_on): Projection => ({
  series_id: s.id,
  occurrence_on,
  id: occurrenceId(s.id, occurrence_on),
  day,
})

/** The turns a weekly goal has in the week of `day`. */
export const turnsIn = (s: SeriesDates, day: Day): Day[] => daysFrom(startOfWeek(day), 7).filter((d) => occursOn(s, d))

/** The next turn of a weekly goal: one at a time, so none while another of that week is still to do. */
const nextTurn = (s: SeriesLike, day: Day, taken: TakenOccurrences): Day | undefined => {
  if (s.ends_on !== null && day > s.ends_on) return undefined
  const turns = turnsIn(s, day)
  return turns.some((d) => taken.get(takenKey(s.id, d))) ? undefined : turns.find((d) => !taken.has(takenKey(s.id, d)))
}

/**
 * Occurrences to show on `days` that are not stored yet.
 * One never touched stays on its past day too, so last night's can still be ticked after midnight.
 * A weekly goal was never promised for a past day. It stays on today until the week's turns are done, and waits on the Monday of later weeks.
 */
export const project = (series: readonly SeriesLike[], days: readonly Day[], today: Day, taken: TakenOccurrences): Projection[] => {
  const out: Projection[] = []
  for (const day of days) {
    for (const s of series) {
      if (s.deleted_at) continue
      if (s.rule.times) {
        const turn = day === today || (day > today && day === startOfWeek(day)) ? nextTurn(s, day, taken) : undefined
        if (turn) out.push(projection(s, turn, day))
      } else if (occursOn(s, day) && !taken.has(takenKey(s.id, day))) out.push(projection(s, day))
    }
  }
  return out
}

/**
 * "This and later" ends a series and starts another the next day. The one that
 * has carried on by today is found by that, and by its name. One that only
 * starts later has no say yet.
 */
const continued = <T extends SeriesLike>(series: T, all: readonly T[], today: Day): T => {
  const { ends_on } = series
  const next = ends_on && ends_on < today && all.find((s) => !s.deleted_at && s.starts_on === addDays(ends_on, 1) && s.text === series.text)
  return next && next.starts_on > series.starts_on ? continued(next, all, today) : series
}

/**
 * Unfinished past days of repeats that no longer matter: today has one of its
 * own, or a later one was missed too. They stay on their day instead of
 * joining today, so "Gym" is never there twice. A weekly goal starts over each
 * week, so what is left of an older week stays there.
 */
export const replacedRepeats = (
  rows: readonly { id: string; series_id: string | null; occurrence_on: Day | null }[],
  series: readonly SeriesLike[],
  today: Day,
): ReadonlySet<string> => {
  const replaced = new Set<string>()
  const latest = new Map<string, { id: string; on: Day }>()
  for (const { id, series_id, occurrence_on: on } of rows) {
    const own = series.find((s) => s.id === series_id)
    if (!own || !on) continue
    const now = continued(own, series, today)
    if (now.rule.times) {
      if (startOfWeek(on) !== startOfWeek(today)) replaced.add(id)
      continue
    }
    const other = latest.get(now.id)
    if (!now.deleted_at && occursOn(now, today)) replaced.add(id)
    else if (!other || on > other.on) {
      if (other) replaced.add(other.id)
      latest.set(now.id, { id, on })
    } else replaced.add(id)
  }
  return replaced
}

/**
 * Missed repeats do not pile up: only the latest missed one is kept, and only
 * when today has no occurrence of its own. It is then stored and rolls over.
 * A weekly goal is on today by itself, so it never has one.
 */
export const missedToKeep = (series: readonly SeriesLike[], today: Day, taken: TakenOccurrences): Projection[] => {
  const out: Projection[] = []
  for (const s of series) {
    if (s.deleted_at || s.rule.times || occursOn(continued(s, series, today), today)) continue
    const last = latestBefore(s, today)
    if (last && !taken.has(takenKey(s.id, last))) {
      out.push(projection(s, last))
    }
  }
  return out
}
