import { keyAfterLastOpen, placeAt } from '@/domain/order/order'
import { safeUrl, suggestLabel } from '@/domain/tasks/links'
import { LIMITS } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'
import { newId } from '../ids'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { liveLinks, liveSteps } from './queries'
import { ensureStored, type TaskRef } from './tasks'

const endKey = (rows: { id: string; position: string }[]) => keyAfterLastOpen(rows.map((r) => ({ ...r, done_at: null })))

export const addStep = async (db: MagpieDB, ref: TaskRef, text: string, ctx: Ctx = {}) => {
  const id = newId()
  const value = text.replace(/\s+/g, ' ').trim().slice(0, LIMITS.stepText)
  if (!value) return null
  let added = true
  await run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const steps = await liveSteps(db, task.id)
      if (steps.length >= LIMITS.steps) {
        added = false
        return []
      }
      return [...edits, { table: 'steps', id, fields: { task_id: task.id, text: value, done: false, position: endKey(steps) } }]
    },
    { ...ctx, label: 'Add step' },
  )
  return added ? id : null
}

/** `ref` is the step's task: a day of a repeat nobody has touched yet is stored first, with its steps. */
export const updateStep = (db: MagpieDB, ref: TaskRef, id: string, patch: Partial<{ text: string; done: boolean }>, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const fields: Record<string, unknown> = { ...patch }
      if (typeof patch.text === 'string') {
        fields.text = patch.text.replace(/\s+/g, ' ').trim().slice(0, LIMITS.stepText)
        if (!fields.text) return []
      }
      const { edits } = await ensureStored(db, ref)
      return [...edits, { table: 'steps', id, fields }]
    },
    { ...ctx, label: 'Edit step' },
  )

export const moveStep = (db: MagpieDB, id: string, taskId: string, index: number, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const others = (await liveSteps(db, taskId)).filter((s) => s.id !== id)
      const { position, rekeyed } = placeAt(others, index)
      return [
        ...rekeyed.map((r): Edit => ({ table: 'steps', id: r.id, fields: { position: r.position } })),
        { table: 'steps', id, fields: { position } },
      ]
    },
    { ...ctx, label: 'Move step' },
  )

export const deleteStep = (db: MagpieDB, ref: TaskRef, id: string, ctx: Ctx = {}) =>
  run(db, async () => [...(await ensureStored(db, ref)).edits, { table: 'steps', id, fields: { deleted_at: isoAt(ctx) } }], {
    ...ctx,
    label: 'Delete step',
  })

/** Only http and https links are kept. Returns null when the link is refused. */
export const addLink = async (db: MagpieDB, ref: TaskRef, url: string, label?: string, ctx: Ctx = {}) => {
  const href = safeUrl(url)
  if (!href) return null
  const id = newId()
  let added = true
  await run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const links = await liveLinks(db, task.id)
      if (links.length >= LIMITS.links) {
        added = false
        return []
      }
      const name = (label ?? '').trim().slice(0, LIMITS.listName) || suggestLabel(href)
      return [...edits, { table: 'links', id, fields: { task_id: task.id, url: href, label: name, position: endKey(links) } }]
    },
    { ...ctx, label: 'Add link' },
  )
  return added ? id : null
}

/** Change a link's label, address or both. A blank label or an unsafe address leaves that part as it was. */
export const updateLink = (db: MagpieDB, ref: TaskRef, id: string, patch: { label?: string; url?: string }, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const label = patch.label?.trim().slice(0, LIMITS.listName)
      const url = patch.url === undefined ? null : safeUrl(patch.url)
      const fields = { ...(label ? { label } : {}), ...(url ? { url } : {}) }
      return Object.keys(fields).length ? [...(await ensureStored(db, ref)).edits, { table: 'links', id, fields }] : []
    },
    { ...ctx, label: 'Edit link' },
  )

export const removeLink = (db: MagpieDB, ref: TaskRef, id: string, ctx: Ctx = {}) =>
  run(db, async () => [...(await ensureStored(db, ref)).edits, { table: 'links', id, fields: { deleted_at: isoAt(ctx) } }], {
    ...ctx,
    label: 'Remove link',
  })
