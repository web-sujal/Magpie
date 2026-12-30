import { describe, expect, it } from 'vitest'
import { sortForDisplay } from '@/domain/order/order'
import { occurrenceId } from '@/domain/repeat/occurrences'
import { at, freshDb, plain } from '@/test/db'
import { addTask, addTaskBelow, deleteTask, moveTask, sendToDay, renameTask, setDone, foldAll, toggleFold, updateTask } from './tasks'
import { tasksInList, tasksOnDay } from './queries'

const day = '2026-12-12'
const order = async (db: ReturnType<typeof freshDb>['db'], d = day) => {
  const { open, done } = sortForDisplay(await tasksOnDay(db, d))
  return { open: open.map((t) => t.text), done: done.map((t) => t.text) }
}

describe('task commands', () => {
  it('adding writes the row and its outbox entry together', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Buy milk', { now: at() })
    expect((await db.tasks.get(id!))?.text).toBe('Buy milk')
    const entry = await db.outbox.get(`tasks:${id}`)
    expect(entry?.fields).toMatchObject({ text: 'Buy milk', scheduled_on: day })
    expect(Object.keys(entry!.clocks).sort()).toEqual(Object.keys(entry!.fields).sort())
  })

  it('new tasks go above done ones; completing tops done; reopening puts it back where it was', async () => {
    const { db } = freshDb()
    const a = await addTask(db, { day }, 'A', { now: at(0) })
    const b = await addTask(db, { day }, 'B', { now: at(1) })
    await setDone(db, a!, true, { now: at(2) })
    await addTask(db, { day }, 'C', { now: at(3) })
    expect(await order(db)).toEqual({ open: ['B', 'C'], done: ['A'] })

    await setDone(db, b!, true, { now: at(4) })
    expect(await order(db)).toEqual({ open: ['C'], done: ['B', 'A'] })

    await setDone(db, a!, false, { now: at(5) })
    expect(await order(db)).toEqual({ open: ['A', 'C'], done: ['B'] })
  })

  it('in a Someday list a done task keeps its place, and so does everything around it', async () => {
    const { db } = freshDb()
    const list = { listId: 'pack' }
    const shown = async () => sortForDisplay(await tasksInList(db, 'pack')).open.map((t) => (t.done_at ? `x ${t.text}` : t.text))
    await addTask(db, list, ['# Gadgets', 'Laptop', 'Charger', '# Clothes', 'Socks'], { now: at(0) })
    const id = async (text: string) => (await tasksInList(db, 'pack')).find((t) => t.text === text)!.id

    await setDone(db, await id('Laptop'), true, { now: at(1) })
    await setDone(db, await id('Socks'), true, { now: at(2) })
    expect(await shown()).toEqual(['Gadgets', 'x Laptop', 'Charger', 'Clothes', 'x Socks'])

    // New ones and moves count the done ones too.
    await addTask(db, list, 'Belt', { now: at(3) })
    await addTaskBelow(db, list, [await id('Laptop')], 'Mouse', { now: at(4) })
    await moveTask(db, await id('Charger'), list, 1, { now: at(5) })
    expect(await shown()).toEqual(['Gadgets', 'Charger', 'x Laptop', 'Mouse', 'Clothes', 'x Socks', 'Belt'])

    await setDone(db, await id('Laptop'), false, { now: at(6) })
    await setDone(db, await id('Socks'), false, { now: at(7) })
    expect(await shown()).toEqual(['Gadgets', 'Charger', 'Laptop', 'Mouse', 'Clothes', 'Socks', 'Belt'])
  })

  it('several lines are added in order, each to its own day, as one undo step', async () => {
    const { db, undo } = freshDb()
    await addTask(db, { day }, ['# Trip', 'Pack', 'Call mum tomorrow', 'Lock up'], { now: at(), undo })
    expect((await order(db)).open).toEqual(['Trip', 'Pack', 'Lock up'])
    expect((await order(db, '2026-12-13')).open).toEqual(['Call mum'])
    await undo.undo(db)
    expect((await order(db)).open).toEqual([])
  })

  it('adds below a task, in order, and a typed date still goes to its own day', async () => {
    const { db, undo } = freshDb()
    const a = await addTask(db, { day }, 'A', { now: at(0) })
    await addTask(db, { day }, 'B', { now: at(1) })
    const { lastHere } = await addTaskBelow(db, { day }, [a!], ['one', 'Call mum tomorrow', 'two today'], { now: at(2), undo })
    expect((await order(db)).open).toEqual(['A', 'one', 'two', 'B'])
    expect((await order(db, '2026-12-13')).open).toEqual(['Call mum'])
    await addTaskBelow(db, { day }, [a!, lastHere!], 'three', { now: at(3) })
    expect((await order(db)).open).toEqual(['A', 'one', 'two', 'three', 'B'])
    await undo.undo(db)
    expect((await order(db)).open).toEqual(['A', 'three', 'B'])
  })

  it('below a folded heading it goes first in the group, and opens it', async () => {
    const { db } = freshDb()
    const h = await addTask(db, { day }, '# Errands', { now: at(0) })
    await addTask(db, { day }, 'post office', { now: at(1) })
    await toggleFold(db, h!, { now: at(2) })
    await addTaskBelow(db, { day }, [h!], 'bank', { now: at(3) })
    expect((await order(db)).open).toEqual(['Errands', 'bank', 'post office'])
    expect((await db.tasks.get(h!))?.folded).toBe(false)
  })

  it('below a repeat that is only projected, the repeats keep their order', async () => {
    const { db } = freshDb()
    const next = '2026-12-13'
    await addTask(db, { day }, ['Gym every day', 'Read every day'], { now: at(0) })
    const refs = (await db.series.toArray())
      .sort((a, b) => (a.text < b.text ? -1 : 1))
      .map((s) => ({ id: occurrenceId(s.id, next), series_id: s.id, occurrence_on: next, day: next }))
    await addTaskBelow(db, { day: next }, refs, 'Stretch', { now: at(1) })
    expect((await order(db, next)).open).toEqual(['Gym', 'Read', 'Stretch'])
  })

  it('below a task that is gone, it goes to the end', async () => {
    const { db } = freshDb()
    await addTask(db, { day }, 'A', { now: at(0) })
    await addTaskBelow(db, { day }, ['gone'], 'B', { now: at(1) })
    expect((await order(db)).open).toEqual(['A', 'B'])
  })

  it('one task keeps its line breaks, also when it is edited', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Pack  bags\n\npassport tomorrow', { now: at() })
    expect(await db.tasks.get(id!)).toMatchObject({ text: 'Pack bags\npassport', scheduled_on: '2026-12-13' })
    await renameTask(db, id!, 'Pack bags\ncharger', { now: at(1) })
    expect((await db.tasks.get(id!))?.text).toBe('Pack bags\ncharger')
  })

  it('order is the same after a reload (a new connection to the same database)', async () => {
    const { db } = freshDb()
    for (const [i, text] of ['one', 'two', 'three'].entries()) await addTask(db, { day }, text, { now: at(i) })
    const three = (await tasksOnDay(db, day)).find((t) => t.text === 'three')!
    await moveTask(db, three.id, { day }, 0, { now: at(9) })
    const before = await order(db)
    db.close()
    const { MagpieDB } = await import('../db')
    const again = new MagpieDB(db.name)
    expect(await order(again)).toEqual(before)
    expect(before.open).toEqual(['three', 'one', 'two'])
  })

  it('moving one task changes one row', async () => {
    const { db } = freshDb()
    for (const [i, text] of ['a', 'b', 'c'].entries()) await addTask(db, { day }, text, { now: at(i) })
    await db.outbox.clear()
    const c = (await tasksOnDay(db, day)).find((t) => t.text === 'c')!
    await moveTask(db, c.id, { day }, 1, { now: at(5) })
    expect(await db.outbox.count()).toBe(1)
    expect((await order(db)).open).toEqual(['a', 'c', 'b'])
  })

  it('a folded heading moves with its tasks', async () => {
    const { db } = freshDb()
    await addTask(db, { day }, 'loose', { now: at(0) })
    const h = await addTask(db, { day }, '# Errands', { now: at(1) })
    await addTask(db, { day }, 'post office', { now: at(2) })
    await toggleFold(db, h!, { now: at(3) })
    await moveTask(db, h!, { day: '2026-12-13' }, 0, { now: at(4) })
    expect((await order(db)).open).toEqual(['loose'])
    expect((await order(db, '2026-12-13')).open).toEqual(['Errands', 'post office'])
  })

  it('folding all headings is one step to undo, and leaves folded ones and tasks alone', async () => {
    const { db, undo } = freshDb()
    const a = (await addTask(db, { day }, '# Gadgets', { now: at(0) }))!
    const t = (await addTask(db, { day }, 'laptop', { now: at(1) }))!
    const b = (await addTask(db, { day }, '# Clothes', { now: at(2) }))!
    await toggleFold(db, b, { now: at(3) })
    const folded = async () => (await db.tasks.bulkGet([a, t, b])).map((x) => x!.folded)
    await foldAll(db, [a, t, b], true, { now: at(4), undo })
    expect(await folded()).toEqual([true, false, true])
    await undo.undo(db)
    expect(await folded()).toEqual([false, false, true])
    await foldAll(db, [a, t, b], false, { now: at(6) })
    expect(await folded()).toEqual([false, false, false])
  })

  it('Shift+L sends a task to the next day', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Call Mom', { now: at() })
    await sendToDay(db, id!, '2026-12-13', { now: at(1) })
    expect((await db.tasks.get(id!))?.scheduled_on).toBe('2026-12-13')
  })

  it('typing "every weekend" creates a series and its first occurrence', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Water plants every weekend', { now: at() })
    const task = await db.tasks.get(id!)
    const series = await db.series.get(task!.series_id!)
    expect(series?.rule).toEqual({ freq: 'week', interval: 1, weekdays: ['sat', 'sun'] })
    expect(id).toBe(occurrenceId(series!.id, day))
    expect(task?.text).toBe('Water plants')
  })

  it('editing a projected occurrence stores it from the series template', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(id!))!.series_id!
    const sunday = { series_id: seriesId, occurrence_on: '2026-12-13', day: '2026-12-13', id: occurrenceId(seriesId, '2026-12-13') }
    await setDone(db, sunday, true, { now: at(1) })
    const stored = await db.tasks.get(sunday.id)
    expect(stored).toMatchObject({ text: 'Water plants', series_id: seriesId, occurrence_on: '2026-12-13' })
    expect(stored?.done_at).not.toBeNull()
  })

  it('Escape-style edits are trimmed and capped', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'x', { now: at() })
    await updateTask(db, id!, { text: '  Buy   oat milk  ' }, { now: at(1) })
    expect((await db.tasks.get(id!))?.text).toBe('Buy oat milk')
  })
})

describe('undo', () => {
  it('each command undo restores the exact rows', async () => {
    const { db, undo } = freshDb()
    const id = await addTask(db, { day }, 'Buy milk', { now: at(0) })
    await addTask(db, { day }, 'Pay rent', { now: at(1) })

    const steps: [string, () => Promise<unknown>][] = [
      ['edit', () => updateTask(db, id!, { text: 'Buy oat milk', highlight: 'teal' }, { undo, now: at(2) })],
      ['complete', () => setDone(db, id!, true, { undo, now: at(3) })],
      ['move', () => moveTask(db, id!, { day: '2026-12-14' }, 0, { undo, now: at(4) })],
      ['delete', () => deleteTask(db, id!, { undo, now: at(5) })],
    ]
    for (const [, step] of steps) {
      const before = plain(await db.tasks.toArray())
      await step()
      expect(plain(await db.tasks.toArray())).not.toEqual(before)
      await undo.undo(db)
      expect(plain(await db.tasks.toArray())).toEqual(before)
    }
  })

  it('undoing an add deletes the row, and the undo itself is queued to sync', async () => {
    const { db, undo } = freshDb()
    const id = await addTask(db, { day }, 'Oops', { undo, now: at(0) })
    await undo.undo(db)
    expect((await db.tasks.get(id!))?.deleted_at).not.toBeNull()
    expect((await db.outbox.get(`tasks:${id}`))?.fields.deleted_at).not.toBeNull()
  })
})

describe('typed dates', () => {
  const now = at() // Saturday 12 December
  it('wins over the day or list it was typed in', async () => {
    const { db } = freshDb()
    const a = await addTask(db, { day }, 'Call the bank tomorrow', { now })
    const b = await addTask(db, { listId: '6f1c9d2e-4b7a-4c3e-9f5d-8a2b1c0e7d64' }, 'Pay rent on 28 dec', { now })
    expect(await db.tasks.get(a!)).toMatchObject({ text: 'Call the bank', scheduled_on: '2026-12-13' })
    expect(await db.tasks.get(b!)).toMatchObject({ text: 'Pay rent', scheduled_on: '2026-12-28', list_id: null })
  })

  it('stays text once dismissed', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Call the bank tomorrow', { now, dismissed: ['tomorrow'] })
    expect(await db.tasks.get(id!)).toMatchObject({ text: 'Call the bank tomorrow', scheduled_on: day })
  })

  it('a repeat starts on its first real day, not the day it was typed on', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day }, 'Gym every mon, thu', { now })
    const task = (await db.tasks.get(id!))!
    expect(task).toMatchObject({ scheduled_on: '2026-12-14', occurrence_on: '2026-12-14' })
    expect((await db.series.get(task.series_id!))?.starts_on).toBe('2026-12-14')
    expect(await db.tasks.count()).toBe(1)
  })

  it('works when editing a name, as one undo step', async () => {
    const { db, undo } = freshDb()
    const id = (await addTask(db, { day }, 'Gym', { now }))!
    await renameTask(db, id, 'Gym every monday', { now, undo })
    const task = (await db.tasks.get(id))!
    expect(task).toMatchObject({ text: 'Gym', scheduled_on: '2026-12-14' })
    expect(await db.series.get(task.series_id!)).toMatchObject({ starts_on: '2026-12-14', text: 'Gym' })
    await undo.undo(db)
    expect(await db.tasks.get(id)).toMatchObject({ text: 'Gym', scheduled_on: day, series_id: null })
  })

  it('moves only this one when the task already repeats', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day }, 'Gym every day', { now }))!
    const { series_id } = (await db.tasks.get(id))!
    await renameTask(db, id, 'Gym on 20 dec', { now })
    expect(await db.tasks.get(id)).toMatchObject({ text: 'Gym', scheduled_on: '2026-12-20', occurrence_on: day, series_id })
  })
})
