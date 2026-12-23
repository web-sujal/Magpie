import { expect, test } from 'vitest'
import { FRAMES, ROWS, TASKS } from './keyboard'

test('every row of the keyboard is equally wide', () => {
  expect(ROWS.map((row) => row.reduce((sum, key) => sum + (key.wide ?? 2), 0))).toEqual([24, 24, 24, 24, 24])
})

test('every key pressed is one that is drawn, once, with what it does', () => {
  const caps = ROWS.flat()
  expect(new Set(caps.map((c) => c.id)).size).toBe(caps.length)
  for (const id of FRAMES.flatMap((f) => f.keys)) expect(caps.find((c) => c.id === id)?.does).toBeTruthy()
})

test('no task is lost on the way', () => {
  for (const frame of FRAMES) expect(frame.days.flat().sort()).toEqual(Object.keys(TASKS).sort())
})
