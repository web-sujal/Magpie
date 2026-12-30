import { describe, expect, it } from 'vitest'
import { find, isTyping, reorderIndex, step, type NavColumn } from './nav'

const col = (id: string, keys: string[], done: string[] = []): NavColumn => ({
  id,
  place: { day: id },
  items: [
    ...keys.map((k) => ({ key: k, ref: k, done: false, placed: true, kind: 'task' as const })),
    ...done.map((k) => ({ key: k, ref: k, done: true, placed: false, kind: 'task' as const })),
  ],
})

describe('keyboard navigation', () => {
  const board = [col('mon', ['a', 'b', 'c']), col('tue', []), col('wed', ['x'])]

  it('J/K stay in the column and stop at the ends', () => {
    expect(step(board, { col: 0, row: 2 }, 'down')).toEqual({ col: 0, row: 2 })
    expect(step(board, { col: 0, row: 0 }, 'up')).toEqual({ col: 0, row: 0 })
  })

  it('H/L keep the row, clamped, and skip empty days', () => {
    expect(step(board, { col: 0, row: 2 }, 'right')).toEqual({ col: 2, row: 0 })
    expect(step(board, { col: 2, row: 0 }, 'left')).toEqual({ col: 0, row: 0 })
  })

  it('the first key selects the first task when nothing is selected', () => {
    expect(step(board, null, 'down')).toEqual({ col: 0, row: 0 })
    expect(find(board, 'x')).toEqual({ col: 2, row: 0 })
  })

  it('Shift+J/K reorder among open tasks only', () => {
    const c = col('mon', ['a', 'b'], ['done'])
    expect(reorderIndex(c, 0, 'down')).toBe(1)
    expect(reorderIndex(c, 1, 'down')).toBeNull()
    expect(reorderIndex(c, 0, 'up')).toBeNull()
  })

  it('treats inputs and editable areas as typing', () => {
    expect(isTyping(document.createElement('input'))).toBe(true)
    expect(isTyping(document.createElement('textarea'))).toBe(true)
    expect(isTyping(document.createElement('div'))).toBe(false)
  })
})
