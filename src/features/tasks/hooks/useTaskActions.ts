'use client'

import { useRouter } from 'next/navigation'
import { useMemo } from 'react'
import { feedback } from '@/lib/feedback'
import { db, undo } from '@/data'
import { useToast } from '@/features/shell/toast'
import { dayName, dayOf } from '@/domain/dates/dates'
import { timeLabel } from '@/domain/dates/time'
import { onScreen } from '@/features/keyboard/hooks/useBoard'
import { afterLayers } from '@/features/phone/hooks/useBackLayer'
import { useUI, type Below } from '@/features/shell/store'
import { HIGHLIGHTS } from '@/domain/tasks/types'
import type { Place } from '@/data/commands/queries'
import { pushSupported } from '@/lib/push'
import { rowsDownTo } from './below'
import { placeKey } from './drop'
import {
  addTask,
  addTaskBelow,
  deleteTask,
  moveTask,
  renameTask,
  sendToDay,
  setDone,
  toggleFold,
  foldAll,
  updateTask,
  type TaskPatch,
  type TaskRef,
} from '@/data/commands/tasks'

/** A typed date can send a task to a day that is not on screen. Say where it went, and offer to go there. */
const sayWhere = async (id: string | null, verb: string) => {
  const day = id && (await db.tasks.get(id))?.scheduled_on
  if (!day || onScreen(placeKey({ day }))) return
  const today = dayOf(new Date())
  useToast.getState().show({
    message: `${verb} ${dayName(day, today)}`,
    action: {
      label: 'Show',
      run: () => useUI.getState().set({ start: day === today ? null : day, adding: null, below: null, selection: null }),
    },
  })
}

/** The first time a task gets a time while reminders are off here, offer them. Once per browser, never again. */
const offerReminders = async (id: string | null, openSettings: () => void) => {
  const time = id && (await db.tasks.get(id))?.at_time
  if (!time || !pushSupported() || (await db.getMeta('reminders')) || (await db.getMeta('remindersOffered'))) return
  await db.setMeta('remindersOffered', true)
  useToast.getState().show({
    message: `Want a nudge at ${timeLabel(time)}?`,
    action: { label: 'Turn on', run: openSettings },
  })
}

// One add below at a time: a quick second Enter must go below what the first one added.
let belowQueue: Promise<unknown> = Promise.resolve()

const addBelow = (below: Below, text: string | readonly string[], dismissed?: readonly string[]) => {
  const next = belowQueue.then(async () => {
    const at = useUI.getState().below ?? below
    const { first, lastHere } = await addTaskBelow(db, at.place, rowsDownTo(at), text, { undo, dismissed })
    if (lastHere && useUI.getState().below)
      useUI.getState().set({ below: { key: lastHere, ref: lastHere, place: at.place, trail: [...at.trail, lastHere] } })
    return first
  })
  belowQueue = next.catch(() => undefined)
  return next
}

// One highlight change at a time: a quick second press must see the colour the first one saved.
let highlightQueue: Promise<unknown> = Promise.resolve()

/** Task commands bound to the device database and the undo stack. Each one also plays its sound and vibration, here only. */
export const useTaskActions = () => {
  const router = useRouter()
  return useMemo(
    () => ({
      /** A list of texts is a task each. `dismissed`: phrases turned back into plain text while typing. */
      add: async (place: Place, text: string | readonly string[], dismissed?: readonly string[], below?: Below | null) => {
        feedback('add')
        const id = below ? await addBelow(below, text, dismissed) : await addTask(db, place, text, { undo, dismissed })
        if (typeof text !== 'string') {
          const message = `Added ${text.length} tasks`
          useToast.getState().show({ message, action: { label: 'Undo', run: () => void undo.undo(db) } })
          return id
        }
        await sayWhere(id, 'Added to')
        await offerReminders(id, () => {
          useUI.getState().set({ adding: null, below: null, selection: null })
          afterLayers(() => router.push('/settings#reminders'))
        })
        return id
      },
      rename: async (ref: TaskRef, text: string, dismissed?: readonly string[]) => {
        await renameTask(db, ref, text, { undo, dismissed })
        await sayWhere(typeof ref === 'string' ? ref : ref.id, 'Moved to')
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
      cycleHighlight: (ref: TaskRef, id: string) => {
        highlightQueue = highlightQueue.then(async () => {
          const current = (await db.tasks.get(id))?.highlight ?? null
          const next = current === null ? HIGHLIGHTS[0] : (HIGHLIGHTS[HIGHLIGHTS.indexOf(current) + 1] ?? null)
          await updateTask(db, ref, { highlight: next }, { undo })
        })
        return highlightQueue
      },
      fold: (id: string) => toggleFold(db, id, { undo }),
      foldAll: (ids: readonly string[], folded: boolean) => foldAll(db, ids, folded, { undo }),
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
    [router],
  )
}
