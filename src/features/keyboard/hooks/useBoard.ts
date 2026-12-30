'use client'

import { useEffect } from 'react'
import { create } from 'zustand'
import type { NavColumn } from './nav'

type Board = {
  columns: Record<string, NavColumn & { order: number }>
  put: (column: NavColumn & { order: number }) => void
  drop: (id: string) => void
}

/** The columns on screen, in order, so the keyboard can move between them. */
export const useBoardStore = create<Board>((set) => ({
  columns: {},
  put: (column) => set((s) => ({ columns: { ...s.columns, [column.id]: column } })),
  drop: (id) =>
    set((s) => {
      const { [id]: _gone, ...rest } = s.columns
      return { columns: rest }
    }),
}))

export const orderedColumns = () => Object.values(useBoardStore.getState().columns).sort((a, b) => a.order - b.order)

/** Is this day or list on screen now? `id` comes from placeKey. An empty day has no column to move through, but it is there. */
export const onScreen = (id: string) =>
  id in useBoardStore.getState().columns || document.querySelector(`[data-place="${CSS.escape(id)}"]`) !== null

/** Register a column's visible items for keyboard navigation. */
export const useRegisterColumn = (column: NavColumn, order: number) => {
  const signature = `${order}|${column.items.map((i) => `${i.key}:${i.done ? 1 : 0}${i.folded ? 1 : 0}${i.text ?? ''}`).join(',')}`
  useEffect(() => {
    useBoardStore.getState().put({ ...column, order })
    return () => useBoardStore.getState().drop(column.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [column.id, signature])
}
