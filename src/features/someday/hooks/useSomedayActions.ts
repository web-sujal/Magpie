'use client'

import { useMemo } from 'react'
import { db, undo } from '@/data'
import { addList, addTab, deleteList, deleteTab, ensureSomeday, moveList, moveTab, renameList, renameTab } from '@/data/commands/someday'

let ensuring: Promise<void> | null = null

export const useSomedayActions = () =>
  useMemo(
    () => ({
      addTab: (name: string) => addTab(db, name, { undo }),
      renameTab: (id: string, name: string) => renameTab(db, id, name, { undo }),
      deleteTab: (id: string) => deleteTab(db, id, { undo }),
      moveTab: (id: string, index: number) => moveTab(db, id, index, { undo }),
      addList: (tabId: string, name: string) => addList(db, tabId, name, { undo }),
      renameList: (id: string, name: string) => renameList(db, id, name, { undo }),
      deleteList: (id: string) => deleteList(db, id, { undo }),
      moveList: (id: string, tabId: string, index?: number) => moveList(db, id, tabId, index, { undo }),
      undo: () => undo.undo(db),
      /** Signed in but never pulled: wait, the sync engine makes the starting tab after the first pull. */
      ensureFirst: () => {
        ensuring ??= (async () => {
          if ((await db.getMeta('userId')) && (await db.getMeta('cursor')) === undefined) return
          await ensureSomeday(db)
        })().finally(() => (ensuring = null))
      },
    }),
    [],
  )
