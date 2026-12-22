'use client'

import { useMemo } from 'react'
import type { Time } from '@/domain/dates/time'
import type { RepeatRule } from '@/domain/repeat/rule'
import { db, undo } from '@/data'
import { feedback } from '@/lib/feedback'
import { addLink, addStep, deleteStep, moveStep, removeLink, updateLink, updateStep } from '@/data/commands/details'
import { carryForward, renameOccurrence, setRepeat, setTime, type DetailChanges } from '@/data/commands/repeat'
import type { TaskRef } from '@/data/commands/tasks'

export const useDetailsActions = () =>
  useMemo(
    () => ({
      addStep: (ref: TaskRef, text: string) => {
        feedback('add')
        return addStep(db, ref, text, { undo })
      },
      updateStep: (ref: TaskRef, id: string, patch: Partial<{ text: string; done: boolean }>) => updateStep(db, ref, id, patch, { undo }),
      moveStep: (id: string, taskId: string, index: number) => moveStep(db, id, taskId, index, { undo }),
      deleteStep: (ref: TaskRef, id: string) => deleteStep(db, ref, id, { undo }),
      addLink: (ref: TaskRef, url: string, label?: string) => addLink(db, ref, url, label, { undo }),
      updateLink: (ref: TaskRef, id: string, patch: { label?: string; url?: string }) => updateLink(db, ref, id, patch, { undo }),
      removeLink: (ref: TaskRef, id: string) => removeLink(db, ref, id, { undo }),
      setRepeat: (ref: TaskRef, rule: RepeatRule | null) => setRepeat(db, ref, rule, { undo }),
      setTime: (ref: TaskRef, time: Time | null) => setTime(db, ref, time, { undo }),
      renameOccurrence: (ref: TaskRef, text: string, scope: 'one' | 'later') => renameOccurrence(db, ref, text, scope, { undo }),
      carryForward: (ref: TaskRef, what: DetailChanges) => carryForward(db, ref, what, { undo }),
    }),
    [],
  )
