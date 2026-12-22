import { describe, expect, it } from 'vitest'
import { sortForDisplay } from '@/domain/order/order'
import { occurrenceId, project } from '@/domain/repeat/occurrences'
import { at, freshDb, plain } from '@/test/db'
import { addLink, addStep, updateLink, updateStep } from './details'
import { tasksInList, tasksOnDay } from './queries'
import { renameOccurrence, setRepeat, setTime } from './repeat'
import { moveLeftBehindToSomeday, needsWelcomeBack, rollover } from './rollover'
import { getSetting, setSetting } from './settings'
import { addList, addTab, deleteTab } from './someday'
import { addTask, deleteTask, moveTask, setDone } from './tasks'

const sat = '2026-12-12'

describe('rollover command', () => {
  it('rolls unfinished tasks onto today above today’s tasks and marks the missed day', async () => {
    const { db } = freshDb()
    await addTask(db, { day: '2026-12-10' }, 'Pay rent', { now: at() })
    await addTask(db, { day: sat }, 'Buy milk', { now: at() })
    expect(await rollover(db, sat, { now: at(1) })).toBe(1)
    const { open } = sortForDisplay(await tasksOnDay(db, sat))
    expect(open.map((t) => [t.text, t.rolled_from])).toEqual([
      ['Pay rent', '2026-12-10'],
      ['Buy milk', null],
    ])
    expect(await rollover(db, sat, { now: at(2) })).toBe(0)
  })

  it('two devices rolling the same rows produce the same result', async () => {
    const a = freshDb().db
    const b = freshDb().db
    for (const db of [a, b]) {
      await db.tasks.bulkPut([
        {
          id: 't1',
          kind: 'task',
          text: 'x',
          scheduled_on: '2026-12-10',
          list_id: null,
          position: 'a0',
          done_at: null,
          highlight: null,
          notes: '',
          folded: false,
          series_id: null,
          occurrence_on: null,
          rolled_from: null,
          created_at: '',
          updated_at: '',
          deleted_at: null,
          clocks: {},
        },
        {
          id: 't2',
          kind: 'task',
          text: 'y',
          scheduled_on: '2026-12-11',
          list_id: null,
          position: 'a0',
          done_at: null,
          highlight: null,
          notes: '',
          folded: false,
          series_id: null,
          occurrence_on: null,
          rolled_from: null,
          created_at: '',
          updated_at: '',
          deleted_at: null,
          clocks: {},
        },
      ])
    }
    await rollover(a, sat, { now: at(1) })
    await rollover(b, sat, { now: at(7) })
    const pick = async (db: typeof a) =>
      (await db.tasks.toArray()).map(({ id, scheduled_on, position, rolled_from }) => ({ id, scheduled_on, position, rolled_from }))
    expect(await pick(a)).toEqual(await pick(b))
  })

  it('after a long gap it asks first, and "move to Someday" puts them in a list', async () => {
    const { db } = freshDb()
    await addTask(db, { day: '2026-12-07' }, 'Old pile', { now: at() })
    await db.setMeta('lastOpened', '2026-12-07')
    expect(await needsWelcomeBack(db, sat)).toBe(true)
    const tab = await addTab(db, 'Home', { now: at() })
    const list = await addList(db, tab, 'Later', { now: at() })
    await moveLeftBehindToSomeday(db, sat, list, { now: at(1) })
    expect((await tasksInList(db, list)).map((t) => t.text)).toEqual(['Old pile'])
    expect(await needsWelcomeBack(db, sat)).toBe(false)
  })

  it('keeps only the latest missed repeat and rolls it over', async () => {
    const { db } = freshDb()
    await addTask(db, { day: '2026-11-14' }, 'Water plants every sat', { now: at() })
    await rollover(db, '2026-12-14', { now: at(1) }) // Monday, a month later
    const today = sortForDisplay(await tasksOnDay(db, '2026-12-14')).open
    expect(today.map((t) => [t.text, t.rolled_from])).toEqual([
      ['Water plants', '2026-11-14'], // the first one, never done, rolled
      ['Water plants', '2026-12-12'], // only the latest missed one, not five
    ])
  })
})

describe('repeat commands', () => {
  it('a deleted occurrence never comes back', async () => {
    const { db } = freshDb()
    const first = await addTask(db, { day: sat }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(first!))!.series_id!
    const sun = { series_id: seriesId, occurrence_on: '2026-12-13', id: occurrenceId(seriesId, '2026-12-13') }
    await deleteTask(db, sun, { now: at(1) })
    const series = await db.series.toArray()
    const taken = new Set((await db.tasks.toArray()).map((t) => `${t.series_id}|${t.occurrence_on}`))
    expect(project(series, ['2026-12-13'], sat, taken)).toEqual([])
  })

  it('moving one keeps it in the series and its day stays taken', async () => {
    const { db } = freshDb()
    const first = await addTask(db, { day: sat }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(first!))!.series_id!
    const sun = { series_id: seriesId, occurrence_on: '2026-12-13', id: occurrenceId(seriesId, '2026-12-13') }
    await moveTask(db, sun, { day: '2026-12-14' }, 0, { now: at(1) })
    const moved = await db.tasks.get(sun.id)
    expect(moved).toMatchObject({ series_id: seriesId, occurrence_on: '2026-12-13', scheduled_on: '2026-12-14' })
  })

  it('"this and later" splits the series; earlier ones keep the old name', async () => {
    const { db } = freshDb()
    const first = await addTask(db, { day: sat }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(first!))!.series_id!
    const nextSat = { series_id: seriesId, occurrence_on: '2026-12-19', id: occurrenceId(seriesId, '2026-12-19') }
    await renameOccurrence(db, nextSat, 'Water and feed plants', 'later', { now: at(1) })
    const series = (await db.series.toArray()).sort((a, b) => a.starts_on.localeCompare(b.starts_on))
    expect(series.map((s) => [s.text, s.starts_on, s.ends_on])).toEqual([
      ['Water plants', sat, '2026-12-18'],
      ['Water and feed plants', '2026-12-19', null],
    ])
    expect((await db.tasks.get(nextSat.id))?.series_id).toBe(series[1].id)
  })

  it('setting a repeat on a plain task, then removing it', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Gym', { now: at() })
    await setRepeat(db, id!, { freq: 'week', interval: 1, weekdays: ['mon', 'thu'] }, { now: at(1) })
    expect((await db.tasks.get(id!))?.series_id).not.toBeNull()
    await setRepeat(db, id!, null, { now: at(2) })
    expect((await db.tasks.get(id!))?.series_id).toBeNull()
    expect((await db.series.toArray())[0].deleted_at).not.toBeNull()
  })
})

describe('Someday and details', () => {
  it('deleting a tab takes its lists and tasks, and undo brings them all back', async () => {
    const { db, undo } = freshDb()
    const tab = await addTab(db, 'Home', { now: at() })
    const list = await addList(db, tab, 'Groceries', { now: at() })
    await addTask(db, { listId: list }, 'Eggs', { now: at() })
    const before = { tasks: plain(await db.tasks.toArray()), lists: plain(await db.lists.toArray()) }
    await deleteTab(db, tab, { undo, now: at(1) })
    expect((await tasksInList(db, list)).length).toBe(0)
    await undo.undo(db)
    expect({ tasks: plain(await db.tasks.toArray()), lists: plain(await db.lists.toArray()) }).toEqual(before)
  })

  it('refuses javascript: links and caps nothing silently', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Read', { now: at() })
    expect(await addLink(db, id!, 'javascript:alert(1)', undefined, { now: at() })).toBeNull()
    const link = await addLink(db, id!, 'https://www.example.com/post', undefined, { now: at() })
    expect((await db.links.get(link!))?.label).toBe('example.com')
  })

  it('edits a link label and address, keeping the address when the new one is unsafe', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Read', { now: at() })
    const link = await addLink(db, id!, 'https://example.com/a', undefined, { now: at() })
    await updateLink(db, link!, { label: 'Notes', url: 'https://example.org/b' }, { now: at(1) })
    expect(await db.links.get(link!)).toMatchObject({ label: 'Notes', url: 'https://example.org/b' })
    await updateLink(db, link!, { label: ' ', url: 'javascript:alert(1)' }, { now: at(2) })
    expect(await db.links.get(link!)).toMatchObject({ label: 'Notes', url: 'https://example.org/b' })
  })

  it('steps tick independently of the task', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Trip', { now: at() })
    const step = await addStep(db, id!, 'Pack', { now: at() })
    await updateStep(db, step!, { done: true }, { now: at(1) })
    await setDone(db, id!, false, { now: at(2) })
    expect((await db.steps.get(step!))?.done).toBe(true)
  })

  it('settings are one row per key', async () => {
    const { db } = freshDb()
    await setSetting(db, 'theme', 'dark', { now: at() })
    await setSetting(db, 'daysShown', 3, { now: at() })
    await setSetting(db, 'theme', 'light', { now: at(1) })
    expect(await getSetting(db, 'theme', 'system')).toBe('light')
    expect(await db.settings.count()).toBe(2)
  })
})

describe('times', () => {
  // Fixed times are in UTC; read them on this machine's clock like the app does.
  const now = new Date(2026, 11, 12, 9, 0).getTime()

  it('a typed time is saved on the task, and on the repeat it starts', async () => {
    const { db } = freshDb()
    const call = await addTask(db, { day: sat }, 'Call the bank tomorrow 5pm', { now })
    expect(await db.tasks.get(call!)).toMatchObject({ text: 'Call the bank', scheduled_on: '2026-12-13', at_time: '17:00' })
    const gym = await addTask(db, { day: sat }, 'Gym every day at 7pm', { now })
    const row = await db.tasks.get(gym!)
    expect(row).toMatchObject({ text: 'Gym', at_time: '19:00' })
    expect(await db.series.get(row!.series_id!)).toMatchObject({ text: 'Gym', at_time: '19:00' })
  })

  it('changing the time of a repeat changes this one and later ones, and undo puts it back', async () => {
    const { db, undo } = freshDb()
    const id = await addTask(db, { day: sat }, 'Gym every day at 7pm', { now })
    const first = (await db.tasks.get(id!))!
    const later = { series_id: first.series_id!, occurrence_on: '2026-12-14', id: occurrenceId(first.series_id!, '2026-12-14') }
    await setTime(db, later, '20:00', { now, undo })
    const moved = (await db.tasks.get(later.id))!
    expect(moved.at_time).toBe('20:00')
    expect(await db.series.get(moved.series_id!)).toMatchObject({ starts_on: '2026-12-14', at_time: '20:00' })
    expect(await db.series.get(first.series_id!)).toMatchObject({ ends_on: '2026-12-13', at_time: '19:00' })
    await undo.undo(db)
    expect(await db.series.get(first.series_id!)).toMatchObject({ ends_on: null, at_time: '19:00' })
  })
})
