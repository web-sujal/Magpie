import { describe, expect, it } from 'vitest'
import { at, freshDb } from '@/test/db'
import { parseBackup } from '../backup'
import type { MagpieDB } from '../db'
import { exportDevice } from '../export'
import { addLink, addStep } from './details'
import { resetAll } from './reset'
import { restoreBackup } from './restore'
import { addList, addTab, ensureSomeday } from './someday'
import { addTask, deleteTask, setDone, updateTask } from './tasks'

const day = '2026-12-12'
const live = async (db: MagpieDB) =>
  Object.fromEntries(
    await Promise.all(
      (['tasks', 'steps', 'links', 'series', 'lists', 'tabs'] as const).map(async (t) => [
        t,
        (await db.store(t).toArray()).filter((r) => !r.deleted_at).map(({ clocks: _c, updated_at: _u, created_at: _a, ...rest }) => rest),
      ]),
    ),
  )
const backupOf = async (db: MagpieDB) => parseBackup(JSON.stringify(await exportDevice(db)))!

const filled = async () => {
  const { db, undo } = freshDb()
  await ensureSomeday(db, { now: at() })
  const task = (await addTask(db, { day }, 'Trip', { now: at() }))!
  await addStep(db, task, 'Pack', { now: at() })
  await addLink(db, task, 'https://example.com', 'Tickets', { now: at() })
  const gym = (await addTask(db, { day }, 'Gym every day', { now: at() }))!
  const list = await addList(db, await addTab(db, 'Ideas', { now: at() }), 'Films', { now: at() })
  await addTask(db, { listId: list }, 'Dune', { now: at() })
  return { db, undo, task, gym }
}

describe('restore', () => {
  it('brings everything back after a reset, and can be undone', async () => {
    const { db, undo } = await filled()
    const before = await live(db)
    const backup = await backupOf(db)
    await resetAll(db, { now: at(1) })
    const empty = await live(db)
    expect(await restoreBackup(db, backup, { undo, now: at(2) })).toBe(3)
    expect(await live(db)).toEqual(before)
    await undo.undo(db)
    expect(await live(db)).toEqual(empty)
  })

  it('fills a new device', async () => {
    const { db } = await filled()
    const { db: other } = freshDb()
    await restoreBackup(other, await backupOf(db), { now: at(1) })
    expect(await live(other)).toEqual(await live(db))
  })

  it('leaves what is here now alone', async () => {
    const { db, task } = await filled()
    const backup = await backupOf(db)
    await updateTask(db, task, { text: 'Trip to Goa' }, { now: at(1) })
    await setDone(db, task, true, { now: at(2) })
    await addTask(db, { day }, 'Newer', { now: at(3) })
    const before = await live(db)
    expect(await restoreBackup(db, backup, { now: at(4) })).toBe(0)
    expect(await live(db)).toEqual(before)
  })

  it('a deleted day of a repeat stays deleted on a new device', async () => {
    const { db, gym } = await filled()
    await deleteTask(db, gym, { now: at(1) })
    const { db: other } = freshDb()
    await restoreBackup(other, await backupOf(db), { now: at(2) })
    expect((await other.tasks.get(gym))?.deleted_at).toBeTruthy()
  })
})

describe('reading a backup', () => {
  it('refuses other files', () => {
    for (const file of ['', 'hello', '[]', 'null', '{"tasks":[]}']) expect(parseBackup(file)).toBeNull()
  })

  it('leaves out broken rows and says how many', async () => {
    const { db } = await filled()
    const file = JSON.parse(JSON.stringify(await exportDevice(db)))
    file.tasks[0].scheduled_on = 'soon'
    file.links[0].url = 'javascript:alert(1)'
    file.tasks[1].user_id = 'someone'
    const backup = parseBackup(JSON.stringify(file))!
    expect(backup.unreadable).toBe(2)
    expect(backup.tables.tasks).toHaveLength(2)
    expect(JSON.stringify(backup)).not.toContain('someone')
  })
})

it('a file from before times existed still restores', async () => {
  const { db } = await filled()
  const file = JSON.parse(JSON.stringify(await exportDevice(db)))
  for (const row of [...file.tasks, ...file.series]) delete row.at_time
  const backup = parseBackup(JSON.stringify(file))!
  expect(backup.unreadable).toBe(0)
  expect(await restoreBackup(freshDb().db, backup, { now: at(5) })).toBe(3)
})
