import { describe, expect, it } from 'vitest'
import { at, freshDb } from '@/test/db'
import { addTask, deleteTask } from './commands/tasks'
import { exportDevice } from './export'

describe('device export', () => {
  it('has every table, deleted rows included, and nothing device-only', async () => {
    const { db } = freshDb()
    await addTask(db, { day: '2026-12-12' }, 'Kept', { now: at() })
    const gone = (await addTask(db, { day: '2026-12-12' }, 'Deleted', { now: at(1) }))!
    await deleteTask(db, gone, { now: at(2) })
    const file = await exportDevice(db, at(3))
    expect(file.version).toBe(1)
    expect(Object.keys(file)).toEqual(expect.arrayContaining(['tabs', 'lists', 'series', 'tasks', 'steps', 'links', 'settings']))
    expect(file).not.toHaveProperty('outbox')
    expect(file).not.toHaveProperty('meta')
    expect((file.tasks as { text: string }[]).map((t) => t.text).sort()).toEqual(['Deleted', 'Kept'])
  })
})
