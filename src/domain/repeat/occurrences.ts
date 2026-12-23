import { v5 as uuidv5 } from 'uuid'
import { addDays, type Day } from '../dates/dates'
import { latestBefore, occursOn, type SeriesDates } from './rule'

/** Fixed namespace so every device derives the same occurrence id. Never change it. */
const OCCURRENCE_NAMESPACE = '6f1c9d2e-4b7a-4c3e-9f5d-8a2b1c0e7d64'

/** Two devices touching the same occurrence create the same row. */
export const occurrenceId = (seriesId: string, day: Day) => uuidv5(`${seriesId}:${day}`, OCCURRENCE_NAMESPACE)

export type SeriesLike = SeriesDates & { id: string; text: string; deleted_at: string | null }

/** `${series_id}|${occurrence_on}` for every stored occurrence, deleted or moved ones included. */
export type TakenOccurrences = ReadonlySet<string>
export const takenKey = (seriesId: string, day: Day) => `${seriesId}|${day}`

export type Projection = { series_id: string; occurrence_on: Day; id: string }

/**
 * Occurrences to show on `days` that are not stored yet.
 * Only today and later: past days show only what was really stored.
 */
export const project = (series: readonly SeriesLike[], days: readonly Day[], today: Day, taken: TakenOccurrences): Projection[] => {
  const out: Projection[] = []
  for (const day of days) {
    if (day < today) continue
    for (const s of series) {
      if (s.deleted_at || !occursOn(s, day) || taken.has(takenKey(s.id, day))) continue
      out.push({ series_id: s.id, occurrence_on: day, id: occurrenceId(s.id, day) })
    }
  }
  return out
}

/**
 * "This and later" ends a series and starts another the next day. The one that
 * carries on is found by that, and by its name.
 */
const continued = <T extends SeriesLike>(series: T, all: readonly T[]): T => {
  const { ends_on } = series
  const next = ends_on && all.find((s) => !s.deleted_at && s.starts_on === addDays(ends_on, 1) && s.text === series.text)
  return next && next.starts_on > series.starts_on ? continued(next, all) : series
}

/**
 * Unfinished past days of repeats that no longer matter: today has one of its
 * own, or a later one was missed too. They stay on their day instead of
 * joining today, so "Gym" is never there twice.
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
    const now = continued(own, series)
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
 */
export const missedToKeep = (series: readonly SeriesLike[], today: Day, taken: TakenOccurrences): Projection[] => {
  const out: Projection[] = []
  for (const s of series) {
    if (s.deleted_at || occursOn(continued(s, series), today)) continue
    const last = latestBefore(s, today)
    if (last && !taken.has(takenKey(s.id, last))) {
      out.push({ series_id: s.id, occurrence_on: last, id: occurrenceId(s.id, last) })
    }
  }
  return out
}
