'use client'

import { useMemo } from 'react'
import { feedback } from '@/lib/feedback'
import { db, undo } from '@/data'
import type { Place } from '@/data/commands/queries'
import {
  addTask,
  deleteTask,
  moveTask,
  sendToDay,
  setDone,
  toggleFold,
  updateTask,
  type TaskPatch,
  type TaskRef,
} from '@/data/commands/tasks'

/** Task commands bound to the device database and the undo stack. */
export const useTaskActions = () =>
  useMemo(
    () => ({
      add: (place: Place, text: string) => (feedback('add'), addTask(db, place, text, { undo })),
      edit: (ref: TaskRef, patch: TaskPatch) => updateTask(db, ref, patch, { undo }),
      setDone: (ref: TaskRef, done: boolean) => setDone(db, ref, done, { undo }),
      remove: (ref: TaskRef) => (feedback('delete'), deleteTask(db, ref, { undo })),
      fold: (id: string) => toggleFold(db, id, { undo }),
      move: (ref: TaskRef, to: Place, index: number) => (feedback('drop'), moveTask(db, ref, to, index, { undo })),
      toDay: (ref: TaskRef, day: string) => (feedback('drop'), sendToDay(db, ref, day, { undo })),
      undo: () => undo.undo(db),
    }),
    [],
  )
