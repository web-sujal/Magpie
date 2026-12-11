import { v5 as uuidv5 } from 'uuid'
import type { Day } from '../dates/dates'
import { latestBefore, occursOn, type SeriesDates } from './rule'

/** Fixed namespace so every device derives the same occurrence id. Never change it. */
const OCCURRENCE_NAMESPACE = '6f1c9d2e-4b7a-4c3e-9f5d-8a2b1c0e7d64'

/** Two devices touching the same occurrence create the same row. */
export const occurrenceId = (seriesId: string, day: Day) => uuidv5(`${seriesId}:${day}`, OCCURRENCE_NAMESPACE)

export type SeriesLike = SeriesDates & { id: string; deleted_at: string | null }

/** `${series_id}|${occurrence_on}` for every stored occurrence, deleted or moved ones included. */
export type TakenOccurrences = ReadonlySet<string>
export const takenKey = (seriesId: string, day: Day) => `${seriesId}|${day}`

export type Projection = { series_id: string; occurrence_on: Day; id: string }

/**
 * Occurrences to show on `days` that are not stored yet.
 * Only today and later: past days show only what was really stored.
 */
export const project = (
  series: readonly SeriesLike[],
  days: readonly Day[],
  today: Day,
  taken: TakenOccurrences,
): Projection[] => {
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
 * Missed repeats do not pile up: only the latest missed one is kept, and only
 * when today has no occurrence of its own. It is then stored and rolls over.
 */
export const missedToKeep = (series: readonly SeriesLike[], today: Day, taken: TakenOccurrences): Projection[] => {
  const out: Projection[] = []
  for (const s of series) {
    if (s.deleted_at || occursOn(s, today)) continue
    const last = latestBefore(s, today)
    if (last && !taken.has(takenKey(s.id, last))) {
      out.push({ series_id: s.id, occurrence_on: last, id: occurrenceId(s.id, last) })
    }
  }
  return out
}
