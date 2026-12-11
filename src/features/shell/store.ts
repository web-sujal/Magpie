'use client'

import { create } from 'zustand'
import type { Day } from '@/domain/dates/dates'
import type { Place } from '@/data/commands/queries'
import type { TaskRef } from '@/data/commands/tasks'

export type DaysShown = 1 | 3 | 5
export type SomedaySize = 'hidden' | 'half' | 'full'

/** A selected task: its key on screen and how to address it in commands. */
export type Selection = { key: string; ref: TaskRef; place: Place }

type UI = {
  daysShown: DaysShown
  /** First day shown. null = follow today. */
  start: Day | null
  selection: Selection | null
  editing: string | null
  /** Where the next "add" goes when the composer opens. */
  adding: Place | null
  somedaySize: SomedaySize
  lastTab: string | null
  details: Selection | null
  /** Repeat and Highlight open independently and stay that way between tasks. */
  detailsRows: { repeat: boolean; highlight: boolean }
  commandOpen: boolean
  /** 'move' when opened with M on a selected task. */
  commandMode: 'run' | 'move'
  helpOpen: boolean
  /** The Someday list open full screen on the phone, so `+` adds to it. */
  phoneList: string | null
  set: (patch: Partial<Omit<UI, 'set'>>) => void
}

export const useUI = create<UI>((set) => ({
  daysShown: 5,
  start: null,
  selection: null,
  editing: null,
  adding: null,
  somedaySize: 'half',
  lastTab: null,
  details: null,
  detailsRows: { repeat: false, highlight: false },
  commandOpen: false,
  commandMode: 'run',
  helpOpen: false,
  phoneList: null,
  set: (patch) => set(patch),
}))
