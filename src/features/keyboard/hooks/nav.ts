import type { Place } from '@/data/commands/queries'
import type { TaskRef } from '@/data/commands/tasks'

export type NavItem = {
  key: string
  ref: TaskRef
  done: boolean
  /** It can be moved and added below. Not a day's done tasks. */
  placed: boolean
  kind: 'task' | 'heading'
  folded?: boolean
  text?: string
}
export type NavColumn = { id: string; place: Place; items: NavItem[] }
export type Pos = { col: number; row: number }

export const find = (columns: readonly NavColumn[], key: string | undefined): Pos | null => {
  if (!key) return null
  for (let col = 0; col < columns.length; col++) {
    const row = columns[col].items.findIndex((i) => i.key === key)
    if (row >= 0) return { col, row }
  }
  return null
}

/**
 * Where the selection goes for H/J/K/L. Up and down stay in the column; left
 * and right keep the row, clamped, skipping empty columns.
 */
export const step = (columns: readonly NavColumn[], from: Pos | null, dir: 'up' | 'down' | 'left' | 'right'): Pos | null => {
  if (columns.every((c) => c.items.length === 0)) return null
  if (!from) {
    const col = columns.findIndex((c) => c.items.length > 0)
    return { col, row: 0 }
  }
  const items = columns[from.col].items
  if (dir === 'up') return { col: from.col, row: Math.max(0, from.row - 1) }
  if (dir === 'down') return { col: from.col, row: Math.min(items.length - 1, from.row + 1) }
  const delta = dir === 'left' ? -1 : 1
  for (let col = from.col + delta; col >= 0 && col < columns.length; col += delta) {
    if (columns[col].items.length > 0) return { col, row: Math.min(from.row, columns[col].items.length - 1) }
  }
  return from
}

/** Index among the column's items that keep their place to move the selected one to with Shift+J / Shift+K. */
export const reorderIndex = (column: NavColumn, row: number, dir: 'up' | 'down'): number | null => {
  const open = column.items.filter((i) => i.placed)
  const index = open.findIndex((i) => i.key === column.items[row]?.key)
  if (index < 0) return null
  const target = dir === 'up' ? index - 1 : index + 1
  return target < 0 || target >= open.length ? null : target
}

const TYPING = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/** Single-key shortcuts never fire while typing. */
export const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null
  return !!el && (TYPING.has(el.tagName) || el.isContentEditable === true)
}
