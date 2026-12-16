'use client'

import { useMemo } from 'react'
import { feedback } from '@/lib/feedback'
import { db, undo } from '@/data'
import { useToast } from '@/features/shell/toast'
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

/** Task commands bound to the device database and the undo stack. Each one also plays its sound and vibration, here only. */
export const useTaskActions = () =>
  useMemo(
    () => ({
      add: (place: Place, text: string) => {
        feedback('add')
        return addTask(db, place, text, { undo })
      },
      edit: (ref: TaskRef, patch: TaskPatch) => updateTask(db, ref, patch, { undo }),
      setDone: (ref: TaskRef, done: boolean) => {
        feedback(done ? 'done' : 'tap')
        return setDone(db, ref, done, { undo })
      },
      remove: async (ref: TaskRef) => {
        feedback('delete')
        await deleteTask(db, ref, { undo })
        useToast.getState().show({ message: 'Task deleted', action: { label: 'Undo', run: () => void undo.undo(db) } })
      },
      fold: (id: string) => toggleFold(db, id, { undo }),
      move: (ref: TaskRef, to: Place, index: number) => {
        feedback('drop')
        return moveTask(db, ref, to, index, { undo })
      },
      toDay: (ref: TaskRef, day: string) => {
        feedback('drop')
        return sendToDay(db, ref, day, { undo })
      },
      undo: () => undo.undo(db),
    }),
    [],
  )
