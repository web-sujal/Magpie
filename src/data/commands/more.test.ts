import { describe, expect, it } from 'vitest'
import { sortForDisplay } from '@/domain/order/order'
import { occurrenceId, project, takenBy } from '@/domain/repeat/occurrences'
import { turnOf } from '@/domain/repeat/rule'
import { stepsFor } from '@/domain/repeat/template'
import type { MagpieDB } from '@/data/db'
import { at, freshDb, plain } from '@/test/db'
import { addLink, addStep, deleteStep, updateLink, updateStep } from './details'
import { tasksInList, tasksOnDay, templateOf } from './queries'
import { carryForward, renameOccurrence, setRepeat, setTime, type DetailChanges } from './repeat'
import { moveLeftBehindToSomeday, needsWelcomeBack, rollover } from './rollover'
import { getSetting, setSetting } from './settings'
import { addList, addShared, addTab, deleteList, deleteTab, ensureSomeday, moveList, renameList, SHARED_LIST_ID } from './someday'
import { addTask, deleteTask, moveTask, renameTask, sendToDay, setDone, updateTask } from './tasks'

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
      ['Water plants', '2026-12-12'], // only the latest missed one, not five, nor the first one that was stored
    ])
    expect(await tasksOnDay(db, '2026-11-14')).toHaveLength(1)
  })
})

describe('a missed repeat', () => {
  const sun = '2026-12-13'
  const texts = async (db: MagpieDB, day: string) => (await tasksOnDay(db, day)).map((t) => t.text)

  it('stays on its day when today has one of its own, so it is never there twice', async () => {
    const { db } = freshDb()
    await addTask(db, { day: sat }, 'Gym every day', { now: at() })
    await addTask(db, { day: sat }, 'Pay rent', { now: at() })
    expect(await rollover(db, sun, { now: at(1440) })).toBe(1)
    expect(await texts(db, sun)).toEqual(['Pay rent'])
    expect(await texts(db, sat)).toEqual(['Gym'])
    await db.setMeta('lastOpened', sat)
    await rollover(db, '2026-12-14', { now: at(2880) })
    // Left behind for good, so it is no reason to ask "Want to start fresh?".
    await deleteTask(db, (await tasksOnDay(db, '2026-12-14'))[0].id, { now: at(2881) })
    await db.setMeta('lastOpened', sat)
    expect(await needsWelcomeBack(db, '2026-12-20')).toBe(false)
  })

  it('also when its time was changed from the next day on', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Gym every day at 7am', { now: at() })
    const seriesId = (await db.tasks.get(id!))!.series_id!
    await setTime(db, { series_id: seriesId, occurrence_on: sun, day: sun, id: occurrenceId(seriesId, sun) }, '08:00', { now: at(1) })
    await rollover(db, sun, { now: at(1440) })
    expect((await tasksOnDay(db, sun)).map((t) => t.at_time)).toEqual(['08:00'])
  })

  it('also when a weekly goal of the same name takes over later on', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Knee holds every day', { now: at() })
    const daily = (await db.series.get((await db.tasks.get(id!))!.series_id!))!
    await db.series.bulkPut([
      { ...daily, ends_on: '2026-12-20' },
      { ...daily, id: 'goal', rule: { freq: 'week', interval: 1, times: 3 }, starts_on: '2026-12-21' },
    ])
    // Sunday, still in the daily one: neither the stored Saturday nor an untouched one may join it.
    await rollover(db, sun, { now: at(1440) })
    expect(await texts(db, sun)).toEqual([])
    await rollover(db, '2026-12-16', { now: at(1440 * 4) })
    expect(await texts(db, '2026-12-16')).toEqual([])
    // The goal has taken over, so the last daily one stays behind too.
    await rollover(db, '2026-12-24', { now: at(1440 * 12) })
    expect(await texts(db, '2026-12-24')).toEqual([])
  })

  it('waits on the days between, and gives way to the next one', async () => {
    const { db } = freshDb()
    await addTask(db, { day: sat }, 'Water plants every sat', { now: at() })
    await rollover(db, sun, { now: at(1440) })
    expect(await tasksOnDay(db, sun)).toMatchObject([{ rolled_from: sat }])
    await rollover(db, '2026-12-19', { now: at(1440 * 7) })
    expect(await texts(db, '2026-12-19')).toEqual([])
  })
})

describe('repeat commands', () => {
  it('a deleted occurrence never comes back', async () => {
    const { db } = freshDb()
    const first = await addTask(db, { day: sat }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(first!))!.series_id!
    const sun = { series_id: seriesId, occurrence_on: '2026-12-13', day: '2026-12-13', id: occurrenceId(seriesId, '2026-12-13') }
    await deleteTask(db, sun, { now: at(1) })
    const series = await db.series.toArray()
    const taken = takenBy(await db.tasks.toArray())
    expect(project(series, ['2026-12-13'], sat, taken)).toEqual([])
  })

  it('moving one keeps it in the series and its day stays taken', async () => {
    const { db } = freshDb()
    const first = await addTask(db, { day: sat }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(first!))!.series_id!
    const sun = { series_id: seriesId, occurrence_on: '2026-12-13', day: '2026-12-13', id: occurrenceId(seriesId, '2026-12-13') }
    await moveTask(db, sun, { day: '2026-12-14' }, 0, { now: at(1) })
    const moved = await db.tasks.get(sun.id)
    expect(moved).toMatchObject({ series_id: seriesId, occurrence_on: '2026-12-13', scheduled_on: '2026-12-14' })
  })

  it('"this and later" splits the series; earlier ones keep the old name', async () => {
    const { db } = freshDb()
    const first = await addTask(db, { day: sat }, 'Water plants every weekend', { now: at() })
    const seriesId = (await db.tasks.get(first!))!.series_id!
    const nextSat = { series_id: seriesId, occurrence_on: '2026-12-19', day: '2026-12-19', id: occurrenceId(seriesId, '2026-12-19') }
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
  it('a list moves within its tab or to another, keeps its tasks, and undo puts it back', async () => {
    const { db, undo } = freshDb()
    const [from, to] = [await addTab(db, 'My lists', { now: at() }), await addTab(db, 'Entertainment', { now: at(1) })]
    const games = await addList(db, from, 'PC games', { now: at(2) })
    await addList(db, to, 'Movies', { now: at(3) })
    await addTask(db, { listId: games }, 'Hollow Knight', { now: at(4) })
    const inTab = async (id: string) => {
      const lists = await db.lists.where('tab_id').equals(id).toArray()
      return lists.sort((a, b) => (a.position < b.position ? -1 : 1)).map((l) => l.name)
    }
    await moveList(db, games, to, undefined, { now: at(5), undo })
    expect([await inTab(from), await inTab(to)]).toEqual([[], ['Movies', 'PC games']])
    expect((await tasksInList(db, games)).map((t) => t.text)).toEqual(['Hollow Knight'])
    await undo.undo(db)
    expect([await inTab(from), await inTab(to)]).toEqual([['PC games'], ['Movies']])
    await moveList(db, games, to, 0, { now: at(6) })
    expect(await inTab(to)).toEqual(['PC games', 'Movies'])
    await moveList(db, games, to, 1, { now: at(7) })
    expect(await inTab(to)).toEqual(['Movies', 'PC games'])
  })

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
    await updateLink(db, id!, link!, { label: 'Notes', url: 'https://example.org/b' }, { now: at(1) })
    expect(await db.links.get(link!)).toMatchObject({ label: 'Notes', url: 'https://example.org/b' })
    await updateLink(db, id!, link!, { label: ' ', url: 'javascript:alert(1)' }, { now: at(2) })
    expect(await db.links.get(link!)).toMatchObject({ label: 'Notes', url: 'https://example.org/b' })
  })

  it('steps tick independently of the task', async () => {
    const { db } = freshDb()
    const id = await addTask(db, { day: sat }, 'Trip', { now: at() })
    const step = await addStep(db, id!, 'Pack', { now: at() })
    await updateStep(db, id!, step!, { done: true }, { now: at(1) })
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
    const later = {
      series_id: first.series_id!,
      occurrence_on: '2026-12-14',
      day: '2026-12-14',
      id: occurrenceId(first.series_id!, '2026-12-14'),
    }
    await setTime(db, later, '20:00', { now, undo })
    const moved = (await db.tasks.get(later.id))!
    expect(moved.at_time).toBe('20:00')
    expect(await db.series.get(moved.series_id!)).toMatchObject({ starts_on: '2026-12-14', at_time: '20:00' })
    expect(await db.series.get(first.series_id!)).toMatchObject({ ends_on: '2026-12-13', at_time: '19:00' })
    await undo.undo(db)
    expect(await db.series.get(first.series_id!)).toMatchObject({ ends_on: null, at_time: '19:00' })
  })
})

describe('changing a repeat', () => {
  const none: DetailChanges = { notes: false, highlight: false, steps: [], links: [] }
  const daily = async () => {
    const { db, undo } = freshDb()
    const id = (await addTask(db, { day: sat }, 'Gym every day at 7pm', { now: at() }))!
    const seriesId = (await db.tasks.get(id))!.series_id!
    const on = (day: string) => ({ series_id: seriesId, occurrence_on: day, day, id: occurrenceId(seriesId, day) })
    return { db, undo, id, on }
  }
  /** What a day shows: stored tasks, and the repeats not stored yet. */
  const shown = async (db: MagpieDB, day: string) => {
    const taken = takenBy(await db.tasks.toArray())
    const series = await db.series.toArray()
    const made = project(series, [day], sat, taken).map((p) => {
      const s = series.find((x) => x.id === p.series_id)!
      return { text: s.text, at: s.at_time, notes: s.notes, done: false, steps: stepsFor(s, p.id).map((x) => x.text) }
    })
    const stored = await Promise.all(
      (await tasksOnDay(db, day)).map(async (t) => ({
        text: t.text,
        at: t.at_time,
        notes: t.notes,
        done: t.done_at !== null,
        steps: (await templateOf(db, t.id)).steps.map((x) => x.text),
      })),
    )
    return [...stored, ...made]
  }

  it.each([
    ['time', (db: MagpieDB, ref: Parameters<typeof setTime>[1]) => setTime(db, ref, '20:00', { now: at(9) })],
    ['rule', (db: MagpieDB, ref: Parameters<typeof setTime>[1]) => setRepeat(db, ref, { freq: 'day', interval: 1 }, { now: at(9) })],
    ['name', (db: MagpieDB, ref: Parameters<typeof setTime>[1]) => renameOccurrence(db, ref, 'Swim', 'later', { now: at(9) })],
  ])('a new %s does not double a later day already ticked, moved or deleted', async (_, change) => {
    const { db, on } = await daily()
    await setDone(db, on('2026-12-15'), true, { now: at(1) })
    await sendToDay(db, on('2026-12-16'), '2026-12-15', { now: at(2) })
    await deleteTask(db, on('2026-12-17'), { now: at(3) })
    await change(db, on('2026-12-14'))
    expect(await shown(db, '2026-12-15')).toHaveLength(2)
    expect(await shown(db, '2026-12-16')).toHaveLength(0)
    expect(await shown(db, '2026-12-17')).toHaveLength(0)
    expect(await shown(db, '2026-12-18')).toHaveLength(1)
  })

  it('later days already opened take the change, except where they were changed on their own', async () => {
    const { db, on } = await daily()
    await updateTask(db, on('2026-12-15'), { notes: 'Bring towel' }, { now: at(1) })
    await setTime(db, on('2026-12-14'), '20:00', { now: at(2) })
    expect(await shown(db, '2026-12-15')).toMatchObject([{ at: '20:00', notes: 'Bring towel' }])
    await updateTask(db, on('2026-12-14'), { notes: 'Legs' }, { now: at(3) })
    await carryForward(db, on('2026-12-14').id, { ...none, notes: true }, { now: at(4) })
    expect(await shown(db, '2026-12-15')).toMatchObject([{ notes: 'Bring towel' }])
    expect(await shown(db, '2026-12-16')).toMatchObject([{ notes: 'Legs' }])
    expect(await shown(db, '2026-12-13')).toMatchObject([{ notes: '', at: '19:00' }])
  })

  it('a step for one day stays there; one for later ones reaches every later day', async () => {
    const { db, undo, on } = await daily()
    await updateTask(db, on('2026-12-15'), { highlight: 'red' }, { now: at(1) })
    await addStep(db, on('2026-12-14'), '20 more pushups', { now: at(2) })
    const stretch = (await addStep(db, on('2026-12-14'), 'Stretch', { now: at(3) }))!
    expect(await shown(db, '2026-12-16')).toMatchObject([{ steps: [] }])
    await carryForward(db, on('2026-12-14'), { ...none, steps: [stretch] }, { now: at(4), undo })
    expect(await shown(db, '2026-12-14')).toMatchObject([{ steps: ['20 more pushups', 'Stretch'] }])
    for (const day of ['2026-12-15', '2026-12-16']) expect(await shown(db, day)).toMatchObject([{ steps: ['Stretch'] }])
    expect(await shown(db, '2026-12-13')).toMatchObject([{ steps: [] }])

    await updateStep(db, on('2026-12-14'), stretch, { text: 'Stretch well' }, { now: at(5) })
    await carryForward(db, on('2026-12-14'), { ...none, steps: [stretch] }, { now: at(6) })
    for (const day of ['2026-12-15', '2026-12-16']) expect(await shown(db, day)).toMatchObject([{ steps: ['Stretch well'] }])
    await deleteStep(db, on('2026-12-14'), stretch, { now: at(7) })
    await carryForward(db, on('2026-12-14'), { ...none, steps: [stretch] }, { now: at(8) })
    for (const day of ['2026-12-15', '2026-12-16']) expect(await shown(db, day)).toMatchObject([{ steps: [] }])
  })

  it('undoing "later ones" puts every day back', async () => {
    const { db, undo, on } = await daily()
    await updateTask(db, on('2026-12-15'), { highlight: 'red' }, { now: at(1) })
    const step = (await addStep(db, on('2026-12-14'), 'Stretch', { now: at(2) }))!
    await carryForward(db, on('2026-12-14'), { ...none, steps: [step] }, { now: at(3), undo })
    await undo.undo(db)
    expect(await shown(db, '2026-12-14')).toMatchObject([{ steps: ['Stretch'] }])
    for (const day of ['2026-12-15', '2026-12-16']) expect(await shown(db, day)).toMatchObject([{ steps: [] }])
  })

  it('a task that starts repeating gives its steps and links to every day, unticked', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day: sat }, 'Gym', { now: at() }))!
    const step = (await addStep(db, id, 'Warm up', { now: at() }))!
    await addLink(db, id, 'https://example.com', 'Plan', { now: at() })
    await updateStep(db, id, step, { done: true }, { now: at() })
    await renameTask(db, id, 'Gym every day', { now: at(1) })
    const [series] = await db.series.toArray()
    const next = { series_id: series.id, occurrence_on: '2026-12-13', day: '2026-12-13', id: occurrenceId(series.id, '2026-12-13') }
    const [mine] = stepsFor(series, next.id)
    // Ticking a step on a day nobody has opened stores that day whole.
    await updateStep(db, next, mine.id, { done: true }, { now: at(2) })
    expect(await db.steps.get(mine.id)).toMatchObject({ task_id: next.id, text: 'Warm up', done: true })
    expect((await templateOf(db, next.id)).links).toMatchObject([{ url: 'https://example.com/', label: 'Plan' }])
    expect(await db.tasks.get(next.id)).toMatchObject({ text: 'Gym', scheduled_on: '2026-12-13' })
  })

  it('undoing a tick on a day nobody had opened leaves the task there', async () => {
    const { db, undo, on } = await daily()
    await setDone(db, on('2026-12-14'), true, { now: at(1), undo })
    await undo.undo(db)
    expect(await shown(db, '2026-12-14')).toMatchObject([{ text: 'Gym', done: false }])
  })

  it('stopping a repeat frees later days that were opened, so editing one cannot start it again', async () => {
    const { db, on } = await daily()
    await updateTask(db, on('2026-12-16'), { notes: 'Bring towel' }, { now: at(1) })
    await setRepeat(db, on('2026-12-14'), null, { now: at(2) })
    expect(await db.tasks.get(on('2026-12-16').id)).toMatchObject({ series_id: null, notes: 'Bring towel' })
    expect(await shown(db, '2026-12-15')).toHaveLength(0)
  })
})

it('"8am and 8pm" adds a task for each, and one undo takes both back', async () => {
  const now = new Date(2026, 11, 12, 7, 0).getTime()
  const { db, undo } = freshDb()
  await addTask(db, { day: sat }, 'Take pills every day 8am and 8pm', { now, undo })
  const rows = sortForDisplay(await tasksOnDay(db, sat)).open
  expect(rows.map((t) => [t.text, t.at_time])).toEqual([
    ['Take pills', '08:00'],
    ['Take pills', '20:00'],
  ])
  expect(await db.series.count()).toBe(2)
  await undo.undo(db)
  expect(await tasksOnDay(db, sat)).toHaveLength(0)
})

it('a task left from an earlier day says so until it is sent to another one', async () => {
  const { db } = freshDb()
  const id = (await addTask(db, { day: '2026-12-10' }, 'Pay rent', { now: at() }))!
  const from = async () => (await db.tasks.get(id))!.rolled_from
  await rollover(db, sat, { now: at(1) })
  await moveTask(db, id, { day: sat }, 0, { now: at(2) })
  expect(await from()).toBe('2026-12-10')
  await sendToDay(db, id, '2026-12-14', { now: at(3) })
  expect(await from()).toBeNull()
})

describe('shared from another app', () => {
  const dosa = { text: 'How to make dosa', notes: 'Soak overnight.', url: 'https://example.com/dosa' }
  const names = async (db: MagpieDB) =>
    (await db.lists.toArray())
      .filter((l) => !l.deleted_at)
      .map((l) => l.name)
      .sort()

  it('goes to its own list, made once, even on an empty device', async () => {
    const { db } = freshDb()
    expect(await addShared(db, dosa, { now: at() })).toBe('Shared from other apps')
    await addShared(db, { ...dosa, text: 'Second', url: null }, { now: at(1) })
    expect(await names(db)).toEqual(['Brain dump', 'Shared from other apps'])
    const rows = sortForDisplay(await tasksInList(db, SHARED_LIST_ID)).open
    expect(rows.map((t) => [t.text, t.notes, t.scheduled_on])).toEqual([
      ['How to make dosa', 'Soak overnight.', null],
      ['Second', 'Soak overnight.', null],
    ])
    expect((await templateOf(db, rows[0].id)).links).toMatchObject([{ url: dosa.url, label: 'example.com' }])
  })

  it('follows a renamed list, and makes a deleted one again without its old tasks', async () => {
    const { db, undo } = freshDb()
    await ensureSomeday(db, { now: at() })
    await addShared(db, dosa, { now: at(1), undo })
    await renameList(db, SHARED_LIST_ID, 'To read', { now: at(2) })
    expect(await addShared(db, dosa, { now: at(3) })).toBe('To read')
    await deleteList(db, SHARED_LIST_ID, { now: at(4) })
    expect(await addShared(db, dosa, { now: at(5), undo })).toBe('Shared from other apps')
    expect(await tasksInList(db, SHARED_LIST_ID)).toHaveLength(1)
    await undo.undo(db)
    expect(await names(db)).toEqual(['Brain dump'])
  })
})

describe('a weekly goal', () => {
  const [sun, mon, tue] = ['2026-12-13', '2026-12-14', '2026-12-15']
  /** What is still to do on `day` when that is today, as refs. */
  const waiting = async (db: MagpieDB, day: string) => {
    const tasks = await db.tasks.toArray()
    return project(await db.series.toArray(), [day], day, takenBy(tasks))
  }
  const later = (day: string) => Date.parse(`${day}T09:00:00.000Z`)

  it('shows one turn at a time until the week is done, twice on one day if you like, and starts over on Monday', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day: sat }, 'System design twice a week', { now: at() }))!
    const first = (await db.tasks.get(id))!
    expect(first).toMatchObject({ text: 'System design', scheduled_on: sat, occurrence_on: '2026-12-07' })
    expect(await waiting(db, sat)).toEqual([])

    await setDone(db, id, true, { now: at(1) })
    const [second] = await waiting(db, sat)
    expect(turnOf((await db.series.toArray())[0].rule, second.occurrence_on)).toEqual({ nth: 2, of: 2 })
    await setDone(db, second, true, { now: at(2) })
    expect(await db.tasks.get(second.id)).toMatchObject({ scheduled_on: sat, occurrence_on: '2026-12-08' })

    expect(await waiting(db, sat)).toEqual([])
    expect(await waiting(db, sun)).toEqual([])
    expect(await waiting(db, mon)).toHaveLength(1)
  })

  it('one left open follows through its week without a missed day, and stays behind when a new week starts', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day: mon }, 'Meditate once a week', { now: later(mon) }))!
    await rollover(db, tue, { now: later(tue) })
    expect(await db.tasks.get(id)).toMatchObject({ scheduled_on: tue, missed_on: null })
    await rollover(db, '2026-12-21', { now: later('2026-12-21') })
    expect(await db.tasks.get(id)).toMatchObject({ scheduled_on: tue })
    expect(await waiting(db, '2026-12-21')).toHaveLength(1)
  })

  it('changes from set days and back without losing or doubling anything', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day: mon }, 'Gym every day', { now: later(mon) }))!
    await setRepeat(db, id, { freq: 'week', interval: 1, times: 7 }, { now: later(mon) })
    expect(await waiting(db, mon)).toEqual([])
    await setDone(db, id, true, { now: later(mon) })
    const [second] = await waiting(db, mon)
    await setDone(db, second, true, { now: later(mon) })
    const [third] = await waiting(db, tue)
    expect(third.occurrence_on).toBe('2026-12-16')

    await setRepeat(db, third, { freq: 'day', interval: 1 }, { now: later(tue) })
    expect(await db.tasks.get(third.id)).toMatchObject({ scheduled_on: tue, occurrence_on: tue })
    expect(await waiting(db, tue)).toEqual([])
    expect(await waiting(db, '2026-12-16')).toHaveLength(1)
  })

  it('renaming later ones on the second turn keeps the count', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day: mon }, 'Knee holds 3x a week', { now: later(mon) }))!
    await setDone(db, id, true, { now: later(mon) })
    const [second] = await waiting(db, mon)
    await renameOccurrence(db, second, 'Knees', 'later', { now: later(mon) })
    expect(await waiting(db, mon)).toEqual([])
    await setDone(db, second.id, true, { now: later(mon) })
    const [third, ...more] = await waiting(db, mon)
    expect(more).toEqual([])
    expect(third.occurrence_on).toBe('2026-12-16')
    await setDone(db, third, true, { now: later(mon) })
    expect(await waiting(db, tue)).toEqual([])
    expect(await waiting(db, '2026-12-21')).toHaveLength(1)
  })
})
