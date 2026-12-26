import { v5 as uuidv5 } from 'uuid'
import { byPosition, keyAfterLastOpen, placeAt } from '@/domain/order/order'
import { suggestLabel } from '@/domain/tasks/links'
import type { SharedTask } from '@/domain/tasks/shared'
import { LIMITS } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'
import { newId } from '../ids'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { mustGet, tasksInList } from './queries'

const clean = (name: string, max: number) => name.replace(/\s+/g, ' ').trim().slice(0, max)
const liveTabs = async (db: MagpieDB) => (await db.tabs.toArray()).filter((t) => !t.deleted_at).sort(byPosition)
const liveLists = async (db: MagpieDB, tabId: string) =>
  (await db.lists.where('tab_id').equals(tabId).toArray()).filter((l) => !l.deleted_at).sort(byPosition)
const endKey = (rows: { id: string; position: string }[]) => keyAfterLastOpen(rows.map((r) => ({ ...r, done_at: null })))

export const addTab = async (db: MagpieDB, name: string, ctx: Ctx & { id?: string } = {}) => {
  const id = ctx.id ?? newId()
  await run(
    db,
    async () => [{ table: 'tabs', id, fields: { name: clean(name, LIMITS.tabName) || 'New tab', position: endKey(await liveTabs(db)) } }],
    { ...ctx, label: 'Add tab' },
  )
  return id
}

export const renameTab = (db: MagpieDB, id: string, name: string, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const value = clean(name, LIMITS.tabName)
      return value ? [{ table: 'tabs', id, fields: { name: value } }] : []
    },
    { ...ctx, label: 'Rename tab' },
  )

export const moveTab = (db: MagpieDB, id: string, index: number, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const others = (await liveTabs(db)).filter((t) => t.id !== id)
      const { position, rekeyed } = placeAt(others, index)
      return [
        ...rekeyed.map((r): Edit => ({ table: 'tabs', id: r.id, fields: { position: r.position } })),
        { table: 'tabs', id, fields: { position } },
      ]
    },
    { ...ctx, label: 'Move tab' },
  )

export const addList = async (db: MagpieDB, tabId: string, name: string, ctx: Ctx & { id?: string } = {}) => {
  const id = ctx.id ?? newId()
  await run(
    db,
    async () => [
      {
        table: 'lists',
        id,
        fields: { tab_id: tabId, name: clean(name, LIMITS.listName) || 'New list', position: endKey(await liveLists(db, tabId)) },
      },
    ],
    { ...ctx, label: 'Add list' },
  )
  return id
}

export const renameList = (db: MagpieDB, id: string, name: string, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const value = clean(name, LIMITS.listName)
      return value ? [{ table: 'lists', id, fields: { name: value } }] : []
    },
    { ...ctx, label: 'Rename list' },
  )

/** Put a list in a tab, its own or another. Without an index it goes to the end. */
export const moveList = (db: MagpieDB, id: string, tabId: string, index: number | undefined, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const others = (await liveLists(db, tabId)).filter((l) => l.id !== id)
      const { position, rekeyed } = placeAt(others, index ?? others.length)
      return [
        ...rekeyed.map((r): Edit => ({ table: 'lists', id: r.id, fields: { position: r.position } })),
        { table: 'lists', id, fields: { tab_id: tabId, position } },
      ]
    },
    { ...ctx, label: 'Move list' },
  )

const deleteListEdits = async (db: MagpieDB, listId: string, iso: string): Promise<Edit[]> => {
  const tasks = (await db.tasks.where('list_id').equals(listId).toArray()).filter((t) => !t.deleted_at)
  return [
    ...tasks.map((t): Edit => ({ table: 'tasks', id: t.id, fields: { deleted_at: iso } })),
    { table: 'lists', id: listId, fields: { deleted_at: iso } },
  ]
}

/** Deleting offers undo, not a confirmation dialog; its tasks go with it and come back with undo. */
export const deleteList = (db: MagpieDB, id: string, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      await mustGet(db.lists.get(id), 'List')
      return deleteListEdits(db, id, isoAt(ctx))
    },
    { ...ctx, label: 'Delete list' },
  )

export const deleteTab = (db: MagpieDB, id: string, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const iso = isoAt(ctx)
      const lists = await liveLists(db, id)
      const edits = (await Promise.all(lists.map((l) => deleteListEdits(db, l.id, iso)))).flat()
      return [...edits, { table: 'tabs', id, fields: { deleted_at: iso } }]
    },
    { ...ctx, label: 'Delete tab' },
  )

/** Fixed ids, so two devices that both make the starting tab and list make the same rows, not two of each. */
const DEFAULTS_NAMESPACE = '6f1c2b7e-93a4-4d0f-8e55-2a9b1c3d4e5f'
export const DEFAULT_TAB_ID = uuidv5('tab:my-lists', DEFAULTS_NAMESPACE)
export const DEFAULT_LIST_ID = uuidv5('list:brain-dump', DEFAULTS_NAMESPACE)
export const LATER_LIST_ID = uuidv5('list:later', DEFAULTS_NAMESPACE)

export const SHARED_LIST_ID = uuidv5('list:shared', DEFAULTS_NAMESPACE)

/** The starting tab and list. `deleted_at` is set too, so they come back if they were deleted before. */
export const starterSomeday = (): Edit[] => [
  { table: 'tabs', id: DEFAULT_TAB_ID, fields: { name: 'My lists', position: endKey([]), deleted_at: null } },
  { table: 'lists', id: DEFAULT_LIST_ID, fields: { tab_id: DEFAULT_TAB_ID, name: 'Brain dump', position: endKey([]), deleted_at: null } },
]

/** A first tab and list, so Someday is never an empty void on a new device. */
export const ensureSomeday = async (db: MagpieDB, ctx: Ctx = {}) => {
  if ((await liveTabs(db)).length > 0) return
  await run(db, async () => starterSomeday(), { now: ctx.now })
}

/**
 * Save something shared from another app at the end of its own list. The list is
 * found by its id, so it can be renamed or moved to another tab; deleted, it is
 * made again in the first tab. Returns the list's name.
 */
export const addShared = async (db: MagpieDB, { text, notes, url }: SharedTask, ctx: Ctx = {}): Promise<string> => {
  let name = 'Shared from other apps'
  await run(
    db,
    async () => {
      const edits: Edit[] = []
      const list = await db.lists.get(SHARED_LIST_ID)
      if (list && !list.deleted_at) name = list.name
      else {
        const tab = (await liveTabs(db))[0]
        if (!tab) edits.push(...starterSomeday())
        const others = tab ? await liveLists(db, tab.id) : [{ id: DEFAULT_LIST_ID, position: endKey([]) }]
        const fields = { tab_id: tab?.id ?? DEFAULT_TAB_ID, name, position: endKey(others), deleted_at: null }
        edits.push({ table: 'lists', id: SHARED_LIST_ID, fields })
      }
      const id = newId()
      const position = keyAfterLastOpen(await tasksInList(db, SHARED_LIST_ID))
      edits.push({ table: 'tasks', id, fields: { kind: 'task', text, notes, scheduled_on: null, list_id: SHARED_LIST_ID, position } })
      if (url) edits.push({ table: 'links', id: newId(), fields: { task_id: id, url, label: suggestLabel(url), position: endKey([]) } })
      return edits
    },
    { ...ctx, label: 'Save shared' },
  )
  return name
}

const LATER = 'Later'

/** The Someday list things are parked in: "Later" in the first tab, made if missing. */
export const laterList = async (db: MagpieDB) => {
  await ensureSomeday(db)
  const tab = (await liveTabs(db))[0]
  const existing = (await liveLists(db, tab.id)).find((l) => l.name === LATER)
  if (existing) return existing.id
  const known = await db.lists.get(LATER_LIST_ID)
  // The fixed id is taken by a deleted "Later" (or one in another tab): make a fresh one.
  return addList(db, tab.id, LATER, known ? {} : { id: LATER_LIST_ID })
}
