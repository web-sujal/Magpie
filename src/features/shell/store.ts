'use client'

import { create } from 'zustand'
import type { Day } from '@/domain/dates/dates'
import type { Place } from '@/data/commands/queries'
import type { TaskRef } from '@/data/commands/tasks'

export type DaysShown = 1 | 3 | 5
export type SomedaySize = 'hidden' | 'half' | 'full'

/** A selected task: its key on screen and how to address it in commands. */
export type Selection = { key: string; ref: TaskRef; place: Place }

/** Where the next tasks go: under this one. It moves on to each task as it is added. */
export type Below = Selection & {
  /** Every row it has been under, oldest first: the newest may not be drawn yet. */
  trail: string[]
}

export type UIPatch = Partial<Omit<UI, 'set'>>

type UI = {
  daysShown: DaysShown
  /** First day shown. null = follow today. */
  start: Day | null
  selection: Selection | null
  editing: string | null
  /** The task swiped aside on the phone, showing what can be done with it. One at a time. */
  swiped: string | null
  /** Where the next "add" goes when the composer opens. */
  adding: Place | null
  /** Adding below a task instead of at the end: an open field in the list, or on the phone the composer. */
  below: Below | null
  somedaySize: SomedaySize
  lastTab: string | null
  details: Selection | null
  /** Remind me, Repeat and Highlight open independently and stay that way between tasks. */
  detailsRows: { time: boolean; repeat: boolean; highlight: boolean }
  commandOpen: boolean
  /** 'move' when opened with M on a selected task. */
  commandMode: 'run' | 'move'
  helpOpen: boolean
  /** "Jump to a date". */
  calendarOpen: boolean
  /** The Someday list open full screen on the phone; `+` adds to it. */
  phoneList: string | null
  /** A task found by the phone's search, selected once its page is on screen. */
  found: Selection | null
  /** Text to start an add field with, e.g. "# " from the header's "Section heading". Cleared once used. */
  prefill: { target: string; text: string } | null
  /** The header's "New list": Someday adds one to its active tab and opens it for renaming. */
  newListRequested: boolean
  set: (patch: UIPatch) => void
}

export const useUI = create<UI>((set) => ({
  daysShown: 5,
  start: null,
  selection: null,
  editing: null,
  swiped: null,
  adding: null,
  below: null,
  somedaySize: 'half',
  lastTab: null,
  details: null,
  detailsRows: { time: false, repeat: false, highlight: false },
  commandOpen: false,
  commandMode: 'run',
  helpOpen: false,
  calendarOpen: false,
  phoneList: null,
  found: null,
  prefill: null,
  newListRequested: false,
  set: (patch) => set(patch),
}))
