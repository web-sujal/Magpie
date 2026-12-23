import type { Highlight } from '@/domain/tasks/types'

export type Cap = {
  /** Unique, since Shift and Ctrl are there twice. */
  id: string
  cap: string
  /** What it does in Magpie. Keys without one do nothing and stay blank. */
  does?: string
  /** Width, in half keys. */
  wide?: number
}

const plain = (letters: string): Cap[] => letters.split('').map((cap) => ({ id: cap, cap }))
const k = (cap: string, does: string, wide?: number): Cap => ({ id: cap, cap, does, wide })

/** Every row is twelve keys wide. What each key does is from features/keyboard. */
export const ROWS: Cap[][] = [
  [
    k('Esc', 'close'),
    k('1', '1 day'),
    ...plain('2'),
    k('3', '3 days'),
    ...plain('4'),
    k('5', '5 days'),
    ...plain('67890'),
    k('Del', 'delete'),
  ],
  [{ id: 'tab', cap: '' }, ...plain('QW'), k('E', 'edit'), k('R', 'repeat'), k('T', 'today'), ...plain('YUIOP'), k('?', 'all keys')],
  [
    { id: 'caps', cap: '', wide: 3 },
    ...plain('A'),
    k('S', 'Someday'),
    k('D', 'details'),
    ...plain('F'),
    k('G', 'go to'),
    k('H', 'left'),
    k('J', 'down'),
    k('K', 'up'),
    k('L', 'right'),
    k('Enter', 'save', 3),
  ],
  [
    k('Shift', 'take the task along', 4),
    k('Z', 'undo'),
    k('X', 'done'),
    k('C', 'colour'),
    ...plain('VB'),
    k('N', 'new'),
    k('M', 'move to'),
    k(',', 'settings'),
    { id: 'shift2', cap: '', wide: 4 },
  ],
  [
    k('Ctrl', 'with K, anything', 4),
    { id: 'alt', cap: '', wide: 3 },
    k('Space', 'fold a heading', 10),
    { id: 'alt2', cap: '', wide: 3 },
    { id: 'ctrl2', cap: '', wide: 4 },
  ],
]

export type Frame = {
  keys: string[]
  says: string
  /** Task ids, day by day, top to bottom. */
  days: string[][]
  on: string
  done?: string[]
  colour?: Record<string, Highlight>
  over?: 'details' | 'command'
}

export const TASKS: Record<string, string> = {
  a: 'Reply to Arjun',
  b: 'Water the plants',
  c: 'Pack for the trip',
  d: 'Pick up the cake',
  e: 'Pay rent',
}

const START = [['a', 'b', 'c'], ['d'], ['e']]
const TICKED = [['a', 'c', 'b'], ['d'], ['e']]
const SENT = [['a', 'b'], ['d', 'c'], ['e']]

/** What the scroll plays, one press at a time. */
export const FRAMES: Frame[] = [
  { keys: ['J'], says: 'Go down a task.', days: START, on: 'b' },
  { keys: ['X'], says: 'Tick it off.', days: TICKED, on: 'b', done: ['b'] },
  { keys: ['K'], says: 'Back up one.', days: TICKED, on: 'c', done: ['b'] },
  { keys: ['Shift', 'L'], says: 'Send it to tomorrow.', days: SENT, on: 'c', done: ['b'] },
  { keys: ['C'], says: 'Give it a colour.', days: SENT, on: 'c', done: ['b'], colour: { c: 'amber' } },
  { keys: ['D'], says: 'Open its steps, notes and links.', days: SENT, on: 'c', done: ['b'], colour: { c: 'amber' }, over: 'details' },
  { keys: ['Ctrl', 'K'], says: 'Find or do anything.', days: SENT, on: 'c', done: ['b'], colour: { c: 'amber' }, over: 'command' },
]
